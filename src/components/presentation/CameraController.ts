import type { CameraKeyframe } from './presentationConfig';

export interface SampledCameraPose {
  pos: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smootherStep(t: number): number {
  const c = clamp01(t);
  return c * c * c * (c * (c * 6 - 15) + 10);
}

/**
 * Catmull-Rom interpolation across scalar control points for silky curved
 * camera flights with zero harsh linear corners.
 */
function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

const _pooledPose: SampledCameraPose = {
  pos: [32, 41, 68],
  lookAt: [-17, 1, 2],
  fov: 50,
};

/**
 * Samples a normalized (0..1) multi-keyframe camera spline with optional subtle
 * ambient breathing motion so even stabilized hero shots feel alive.
 */
export function sampleCameraTrack(
  track: CameraKeyframe[],
  rawProgress: number,
  elapsedSec: number,
  reducedMotion: boolean,
  breathingAmp = 0.14
): SampledCameraPose {
  if (track.length === 0) {
    _pooledPose.pos[0] = 32;
    _pooledPose.pos[1] = 41;
    _pooledPose.pos[2] = 68;
    _pooledPose.lookAt[0] = -17;
    _pooledPose.lookAt[1] = 1;
    _pooledPose.lookAt[2] = 2;
    _pooledPose.fov = 50;
    return _pooledPose;
  }
  if (track.length === 1) {
    const k = track[0];
    _pooledPose.pos[0] = k.pos[0];
    _pooledPose.pos[1] = k.pos[1];
    _pooledPose.pos[2] = k.pos[2];
    _pooledPose.lookAt[0] = k.lookAt[0];
    _pooledPose.lookAt[1] = k.lookAt[1];
    _pooledPose.lookAt[2] = k.lookAt[2];
    _pooledPose.fov = k.fov ?? 52;
    return _pooledPose;
  }

  const p = clamp01(rawProgress);

  // Locate surrounding keyframe segment
  let seg = track.length - 2;
  for (let i = 0; i < track.length - 1; i++) {
    if (p <= track[i + 1].at) {
      seg = i;
      break;
    }
  }

  const k0 = track[Math.max(0, seg - 1)];
  const k1 = track[seg];
  const k2 = track[Math.min(track.length - 1, seg + 1)];
  const k3 = track[Math.min(track.length - 1, seg + 2)];

  const span = Math.max(0.0001, k2.at - k1.at);
  const localT = smootherStep((p - k1.at) / span);

  const px = catmullRom(k0.pos[0], k1.pos[0], k2.pos[0], k3.pos[0], localT);
  const py = catmullRom(k0.pos[1], k1.pos[1], k2.pos[1], k3.pos[1], localT);
  const pz = catmullRom(k0.pos[2], k1.pos[2], k2.pos[2], k3.pos[2], localT);

  const lx = catmullRom(k0.lookAt[0], k1.lookAt[0], k2.lookAt[0], k3.lookAt[0], localT);
  const ly = catmullRom(k0.lookAt[1], k1.lookAt[1], k2.lookAt[1], k3.lookAt[1], localT);
  const lz = catmullRom(k0.lookAt[2], k1.lookAt[2], k2.lookAt[2], k3.lookAt[2], localT);

  const f1 = k1.fov ?? 52;
  const f2 = k2.fov ?? 52;
  _pooledPose.fov = f1 + (f2 - f1) * localT;
  _pooledPose.lookAt[0] = lx;
  _pooledPose.lookAt[1] = ly;
  _pooledPose.lookAt[2] = lz;

  if (reducedMotion || breathingAmp <= 0) {
    _pooledPose.pos[0] = px;
    _pooledPose.pos[1] = py;
    _pooledPose.pos[2] = pz;
    return _pooledPose;
  }

  // Gentle breathing drift (safe even inside indoor rooms)
  _pooledPose.pos[0] = px + Math.sin(elapsedSec * 0.55) * breathingAmp;
  _pooledPose.pos[1] = py + Math.cos(elapsedSec * 0.42) * breathingAmp * 0.45;
  _pooledPose.pos[2] = pz + Math.cos(elapsedSec * 0.48) * breathingAmp * 0.65;
  return _pooledPose;
}
