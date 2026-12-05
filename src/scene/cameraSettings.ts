export interface CameraSettings {
  /** Horizontal touchpad/mouse sensitivity multiplier (0.20 - 2.50) */
  sensitivityX: number;
  /** Vertical touchpad/mouse sensitivity multiplier (0.20 - 2.50) */
  sensitivityY: number;
  /** Overall rotation speed multiplier (0.40 - 2.20) */
  rotationSpeed: number;
  /** Camera look smoothing factor (0 = direct/instant, 0.85 = very silky) */
  smoothing: number;
  /** Invert vertical look axis */
  invertY: boolean;
  /** Auto-request Pointer Lock when clicking viewport */
  pointerLockAuto: boolean;
  /** Allow continuous glide look without holding buttons if Pointer Lock is unavailable/denied */
  touchpadGlideFallback: boolean;
}

export const CAMERA_SETTINGS_STORAGE_KEY = 'horta_camera_settings_v1';
export const CONTROLS_GUIDE_SEEN_KEY = 'horta_controls_guide_seen_v1';

export const DEFAULT_CAMERA_SETTINGS: CameraSettings = {
  sensitivityX: 0.95,
  sensitivityY: 0.8,
  rotationSpeed: 1.0,
  smoothing: 0.35,
  invertY: false,
  pointerLockAuto: true,
  touchpadGlideFallback: true,
};

function clampStep(value: number, min: number, max: number, step: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  const clamped = Math.max(min, Math.min(max, value));
  return Math.round(clamped / step) * step;
}

export function sanitizeCameraSettings(
  partial: Partial<CameraSettings> | null | undefined,
  base: CameraSettings = DEFAULT_CAMERA_SETTINGS
): CameraSettings {
  const src = partial ?? {};
  return {
    sensitivityX: Number(
      clampStep(src.sensitivityX ?? base.sensitivityX, 0.2, 2.5, 0.05, base.sensitivityX).toFixed(2)
    ),
    sensitivityY: Number(
      clampStep(src.sensitivityY ?? base.sensitivityY, 0.2, 2.5, 0.05, base.sensitivityY).toFixed(2)
    ),
    rotationSpeed: Number(
      clampStep(src.rotationSpeed ?? base.rotationSpeed, 0.4, 2.2, 0.05, base.rotationSpeed).toFixed(2)
    ),
    smoothing: Number(
      clampStep(src.smoothing ?? base.smoothing, 0, 0.85, 0.05, base.smoothing).toFixed(2)
    ),
    invertY: typeof src.invertY === 'boolean' ? src.invertY : base.invertY,
    pointerLockAuto:
      typeof src.pointerLockAuto === 'boolean' ? src.pointerLockAuto : base.pointerLockAuto,
    touchpadGlideFallback:
      typeof src.touchpadGlideFallback === 'boolean'
        ? src.touchpadGlideFallback
        : base.touchpadGlideFallback,
  };
}

export function loadCameraSettings(): CameraSettings {
  try {
    const raw = localStorage.getItem(CAMERA_SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CameraSettings>;
      return sanitizeCameraSettings(parsed, DEFAULT_CAMERA_SETTINGS);
    }
    // Migrate legacy single sensitivity / pointer lock keys if present
    const legacySens = Number(localStorage.getItem('horta_mouse_sens'));
    const legacyLock = localStorage.getItem('horta_pointer_lock');
    return sanitizeCameraSettings(
      {
        sensitivityX:
          Number.isFinite(legacySens) && legacySens >= 0.25 && legacySens <= 2.5
            ? legacySens
            : DEFAULT_CAMERA_SETTINGS.sensitivityX,
        sensitivityY:
          Number.isFinite(legacySens) && legacySens >= 0.25 && legacySens <= 2.5
            ? Math.max(0.2, legacySens * 0.85)
            : DEFAULT_CAMERA_SETTINGS.sensitivityY,
        pointerLockAuto: legacyLock === '0' ? false : DEFAULT_CAMERA_SETTINGS.pointerLockAuto,
      },
      DEFAULT_CAMERA_SETTINGS
    );
  } catch {
    return { ...DEFAULT_CAMERA_SETTINGS };
  }
}

export function saveCameraSettings(settings: CameraSettings): void {
  try {
    localStorage.setItem(CAMERA_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    localStorage.setItem('horta_mouse_sens', String(settings.sensitivityX));
    localStorage.setItem('horta_pointer_lock', settings.pointerLockAuto ? '1' : '0');
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function isDefaultCameraSettings(settings: CameraSettings): boolean {
  return (
    Math.abs(settings.sensitivityX - DEFAULT_CAMERA_SETTINGS.sensitivityX) < 0.005 &&
    Math.abs(settings.sensitivityY - DEFAULT_CAMERA_SETTINGS.sensitivityY) < 0.005 &&
    Math.abs(settings.rotationSpeed - DEFAULT_CAMERA_SETTINGS.rotationSpeed) < 0.005 &&
    Math.abs(settings.smoothing - DEFAULT_CAMERA_SETTINGS.smoothing) < 0.005 &&
    settings.invertY === DEFAULT_CAMERA_SETTINGS.invertY &&
    settings.pointerLockAuto === DEFAULT_CAMERA_SETTINGS.pointerLockAuto &&
    settings.touchpadGlideFallback === DEFAULT_CAMERA_SETTINGS.touchpadGlideFallback
  );
}
