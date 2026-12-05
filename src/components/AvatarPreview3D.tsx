import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Rotate3d } from 'lucide-react';
import { AvatarGender, DEFAULT_SKIN_COLOR, MultiplayerPlayer } from '../scene/data';
import {
  applyAvatarSkinTone,
  buildStylizedAvatar,
  BuiltAvatarVisual,
  disposeAvatarGroup,
} from '../scene/avatarBuilder';

interface AvatarPreview3DProps {
  gender: AvatarGender;
  color: string;
  skinColor?: string;
  heightClass?: string;
  showHint?: boolean;
  className?: string;
}

/**
 * Interactive 3D studio preview rendering the exact in-game stylized chibi avatar.
 * Supports pointer/touch 360° drag rotation, smooth idle sway, friendly wave gesture,
 * and instant shirt + skin tone updates without rebuilding geometry.
 */
export function AvatarPreview3D({
  gender,
  color,
  skinColor = DEFAULT_SKIN_COLOR,
  heightClass = 'h-52 sm:h-60',
  showHint = true,
  className = '',
}: AvatarPreview3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const avatarRef = useRef<BuiltAvatarVisual | null>(null);
  const rootGroupRef = useRef<THREE.Group | null>(null);
  const colorRef = useRef(color);
  colorRef.current = color;
  const skinColorRef = useRef(skinColor);
  skinColorRef.current = skinColor;

  const waveTimerRef = useRef(0);
  const dragStateRef = useRef({
    active: false,
    pointerId: -1,
    lastX: 0,
    yaw: 0.22,
    autoResumeAt: 0,
  });

  // Boot dedicated lightweight Three.js studio renderer once per mount
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    const width = Math.max(120, host.clientWidth || 280);
    const height = Math.max(120, host.clientHeight || 220);

    const camera = new THREE.PerspectiveCamera(31, width / height, 0.1, 20);
    camera.position.set(0, 1.07, 3.65);
    camera.lookAt(0, 0.94, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'default',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    host.appendChild(renderer.domElement);

    // Warm botanical 3-point studio lighting so all skin tones & shirt colors read accurately
    const hemi = new THREE.HemisphereLight(0xf6f3ea, 0x1a3324, 1.18);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff9ef, 1.65);
    keyLight.position.set(2.4, 3.8, 3.2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xd9f2e1, 0.68);
    fillLight.position.set(-2.6, 1.9, 1.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x86efac, 0.78);
    rimLight.position.set(-1.4, 2.7, -3.2);
    scene.add(rimLight);

    // Botanical stone/forest turntable pedestal with subtle warm sage ring
    const pedestalGeo = new THREE.CylinderGeometry(0.68, 0.76, 0.09, 32);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x162f22,
      roughness: 0.52,
      metalness: 0.18,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = -0.045;
    scene.add(pedestal);

    const ringGeo = new THREE.TorusGeometry(0.685, 0.013, 10, 44);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x86efac,
      transparent: true,
      opacity: 0.72,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.002;
    scene.add(ring);

    const rootGroup = new THREE.Group();
    rootGroup.rotation.y = dragStateRef.current.yaw;
    scene.add(rootGroup);
    rootGroupRef.current = rootGroup;

    const onResize = () => {
      if (!host) return;
      const w = Math.max(120, host.clientWidth);
      const h = Math.max(120, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(host);

    let rafId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden) {
        lastTime = now;
        return;
      }
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      const drag = dragStateRef.current;
      if (!drag.active && now > drag.autoResumeAt) {
        drag.yaw += dt * 0.42;
      }
      rootGroup.rotation.y += (drag.yaw - rootGroup.rotation.y) * Math.min(1, dt * 12);

      const av = avatarRef.current;
      if (av) {
        // Gentle idle breathing
        av.bodyGroup.position.y = Math.sin(t * 2.3) * 0.013;
        av.headGroup.rotation.y = Math.sin(t * 1.1) * 0.06;
        av.headGroup.rotation.z = Math.sin(t * 0.9) * 0.024;

        // Right arm (+X) outward angle uses positive Z rotation so arm never clips torso or head
        if (waveTimerRef.current > 0) {
          waveTimerRef.current = Math.max(0, waveTimerRef.current - dt);
          const u = waveTimerRef.current / 0.85;
          const env = Math.sin(u * Math.PI);
          const targetRx = -2.35 * env;
          const targetRz = 0.14 + 0.42 * env + Math.sin(t * 13) * 0.22 * env;
          av.armRPivot.rotation.x = THREE.MathUtils.damp(av.armRPivot.rotation.x, targetRx, 14, dt);
          av.armRPivot.rotation.z = THREE.MathUtils.damp(av.armRPivot.rotation.z, targetRz, 14, dt);
          av.handRPivot.rotation.z = THREE.MathUtils.damp(
            av.handRPivot.rotation.z,
            Math.sin(t * 13) * 0.18 * env,
            14,
            dt
          );
          av.fingersRPivot.rotation.z = THREE.MathUtils.damp(
            av.fingersRPivot.rotation.z,
            -0.26 + 0.3 * env,
            14,
            dt
          );
          av.armLPivot.rotation.z = THREE.MathUtils.damp(
            av.armLPivot.rotation.z,
            -(0.14 + 0.05 * env),
            12,
            dt
          );
        } else {
          const sway = Math.sin(t * 2.3) * 0.022;
          av.armRPivot.rotation.x = THREE.MathUtils.damp(av.armRPivot.rotation.x, 0, 10, dt);
          av.armRPivot.rotation.z = THREE.MathUtils.damp(av.armRPivot.rotation.z, 0.14 + sway, 10, dt);
          av.handRPivot.rotation.z = THREE.MathUtils.damp(av.handRPivot.rotation.z, 0, 10, dt);
          av.fingersRPivot.rotation.z = THREE.MathUtils.damp(av.fingersRPivot.rotation.z, -0.26, 10, dt);
          av.armLPivot.rotation.z = THREE.MathUtils.damp(av.armLPivot.rotation.z, -(0.14 + sway), 10, dt);
        }
      }

      ringMat.opacity = 0.56 + Math.sin(t * 2.4) * 0.14;
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      if (avatarRef.current) {
        rootGroup.remove(avatarRef.current.g);
        disposeAvatarGroup(avatarRef.current.g);
        avatarRef.current = null;
      }
      rootGroupRef.current = null;
      pedestalGeo.dispose();
      pedestalMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Rebuild avatar mesh only when gender changes
  useEffect(() => {
    const rootGroup = rootGroupRef.current;
    if (!rootGroup) return;

    if (avatarRef.current) {
      rootGroup.remove(avatarRef.current.g);
      disposeAvatarGroup(avatarRef.current.g);
      avatarRef.current = null;
    }

    const dummyPlayer: MultiplayerPlayer = {
      id: 'preview',
      name: '',
      color: colorRef.current || '#181a1f',
      skinColor: skinColorRef.current || DEFAULT_SKIN_COLOR,
      gender,
      role: 'aluno',
      isAdmin: false,
      active: true,
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      score: 0,
      goals: 0,
      stampsCount: 0,
      pose: 'none',
      poseAt: 0,
      emote: '',
      emoteAt: 0,
    };

    const built = buildStylizedAvatar(dummyPlayer);
    built.nameSprite.visible = false;
    rootGroup.add(built.g);
    avatarRef.current = built;
    waveTimerRef.current = 0.85;
  }, [gender]);

  // Instant shirt color update (zero geometry rebuild)
  useEffect(() => {
    const av = avatarRef.current;
    if (!av) return;
    try {
      av.bodyMat.color.set(color);
      waveTimerRef.current = Math.max(waveTimerRef.current, 0.35);
    } catch {
      // Ignore invalid color string
    }
  }, [color]);

  // Instant skin tone update (zero geometry rebuild)
  useEffect(() => {
    const av = avatarRef.current;
    if (!av) return;
    applyAvatarSkinTone(av.skinMat, av.earInnerMat, skinColor);
  }, [skinColor]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStateRef.current.active = true;
    dragStateRef.current.pointerId = e.pointerId;
    dragStateRef.current.lastX = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragStateRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.lastX;
    d.lastX = e.clientX;
    d.yaw += dx * 0.012;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragStateRef.current;
    if (d.pointerId !== e.pointerId) return;
    d.active = false;
    d.pointerId = -1;
    d.autoResumeAt = performance.now() + 2600;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <div
      ref={hostRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      role="img"
      aria-label={`Prévia 3D interativa do personagem ${gender}. Arraste para girar.`}
      className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-[#d6ccb4]/30 bg-[radial-gradient(circle_at_50%_38%,#1f4431_0%,#11261b_58%,#09150f_100%)] shadow-[inset_0_1px_0_rgba(244,239,228,0.14)] cursor-grab active:cursor-grabbing touch-none select-none ${className}`}
    >
      {showHint && (
        <div className="pointer-events-none absolute bottom-2.5 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#09150f]/82 border border-[#d6ccb4]/28 text-[11px] font-semibold text-[#e6e0d0]">
          <Rotate3d className="w-3.5 h-3.5 text-[#86efac]" aria-hidden="true" />
          <span>Arraste 360°</span>
        </div>
      )}
    </div>
  );
}
