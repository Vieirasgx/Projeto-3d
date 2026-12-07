import * as THREE from 'three';
import {
  DEFAULT_EXHIBITION_IMAGES,
  DoorGroup,
  EXHIBITION_PROJECTS,
  GOLDEN_SEEDS,
  PLANTS,
  PROERD_AREA_POS,
  PlantSpec,
  RECOGNITION_AREA_POS,
  TEACHER_TRIBUTES,
  TEACHER_TRIBUTE_MESSAGE,
  TEACHER_TRIBUTE_RESERVED_SLOTS,
  TEACHER_TRIBUTE_TITLE,
} from './data';

export interface Collider {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y0: number;
  y1: number;
  d?: DoorData;
}

export interface DoorData {
  g: THREE.Group;
  base: number;
  delta: number;
  t: number;
  target: number;
  grp: DoorGroup;
}

export interface LockedDoorRef {
  x: number;
  z: number;
}

export interface ChalkboardRef {
  x: number;
  z: number;
  roomName: string;
}

export interface ExhibitionBoardRef {
  id: string;
  title: string;
  room: string;
  x: number;
  z: number;
}

export interface TireData {
  i: number;
  grp: THREE.Group;
  pl: THREE.Group;
  fr: THREE.Mesh;
  P: PlantSpec;
  tag: THREE.Sprite | null;
  nome: string | null;
}

export interface BallData {
  g: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  b: [number, number, number, number];
}

export interface ProximityAction {
  x: number;
  z: number;
  r: number;
  kind:
    | 'door'
    | 'locked'
    | 'water'
    | 'compost'
    | 'compost_quiz'
    | 'tire'
    | 'spray'
    | 'ball'
    | 'football'
    | 'chalkboard'
    | 'exhibition'
    | 'bell'
    | 'sit'
    | 'proerd'
    | 'ranking'
    | 'teachers';
  label: () => string;
  run: () => void;
  sp?: THREE.Sprite;
}

export interface InteractPadRef {
  mesh: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  x: number;
  baseY: number;
  z: number;
  baseScale: number;
  baseOpacity: number;
  maxDist: number;
  phase: number;
}

export interface SprayCanData {
  id: number;
  g: THREE.Group;
  x: number;
  y: number;
  z: number;
  color: string;
  roomName: string;
}

export interface GoldenSeedRef {
  id: string;
  label: string;
  x: number;
  z: number;
  mesh: THREE.Group;
  collected: boolean;
}

export interface SeatSpot {
  x: number;
  z: number;
  yaw: number;
}

export interface PodiumEntryVisual {
  name: string;
  color: string;
  score: number;
}

export interface ProerdMascotRef {
  pos: { x: number; z: number };
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  armRPivot: THREE.Group;
  armLPivot: THREE.Group;
  tailPivot: THREE.Group;
}

export interface WorldRefs {
  scene: THREE.Scene;
  hemiLight: THREE.HemisphereLight;
  dirLight: THREE.DirectionalLight;
  doors: DoorData[];
  lockedDoors: LockedDoorRef[];
  chalkboards: ChalkboardRef[];
  exhibitionBoards: ExhibitionBoardRef[];
  updateChalkboardText: (text: string) => void;
  updateExhibitionImage: (id: string, dataUrl: string | null) => void;
  updatePodium: (top3: PodiumEntryVisual[]) => void;
  updateRankingBoard: (entriesFrom4th: PodiumEntryVisual[], totalCount: number) => void;
  rankingBoardHit: THREE.Mesh;
  teacherGalleryHit: THREE.Mesh;
  gpsTrail: Array<{
    g: THREE.Group;
    mat: THREE.MeshBasicMaterial;
    tipMat: THREE.MeshBasicMaterial;
    rimMat: THREE.MeshBasicMaterial;
  }>;
  gpsBeacon: THREE.Group;
  teacherWaveTargets: Array<{ armPivot: THREE.Object3D; phase: number }>;
  compostPos: { x: number; z: number };
  bellPos: { x: number; z: number };
  bellPivot: THREE.Group;
  proerdMascot: ProerdMascotRef;
  interactPads: InteractPadRef[];
  colliders: Collider[];
  telhado: THREE.Group;
  rede: THREE.Group;
  lab: THREE.Group;
  tires: TireData[];
  balls: BallData[];
  rain: THREE.Points;
  rainPositions: Float32Array;
  rainCount: number;
  actions: ProximityAction[];
  sprayCans: SprayCanData[];
  paintables: THREE.Mesh[];
  footballMarkers: { courtIndex: 0 | 1; x: number; z: number }[];
  goldenSeeds: GoldenSeedRef[];
  seatSpots: SeatSpot[];
}

export function createTextSprite(text: string, bg = 'rgba(255,255,255,0.9)', width = 2.0): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#1d2a19';
    ctx.font = 'bold 24px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.slice(0, 22), 128, 32);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      depthTest: true,
      depthWrite: false,
      transparent: true,
    })
  );
  sprite.scale.set(width, width / 4, 1);
  sprite.renderOrder = 4;
  return sprite;
}

export function createNameLabelSprite(text: string, isAdmin = false): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 96);
    const label = text.slice(0, 22);
    ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    ctx.strokeStyle = 'rgba(12, 18, 10, 0.9)';
    ctx.lineWidth = 7;
    ctx.strokeText(label, 256, 48);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = isAdmin ? '#fde047' : '#ffffff';
    ctx.fillText(label, 256, 48);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    })
  );
  sprite.scale.set(1.55, 0.29, 1);
  sprite.renderOrder = 5;
  return sprite;
}

function createBadgeSprite(label: string, bg = '#1f3b26'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(6, 10, 148, 44, 14);
    ctx.fill();
    ctx.strokeStyle = '#d7e8c8';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#f5faef';
    ctx.font = 'bold 22px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label.slice(0, 10), 80, 33);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      depthTest: true,
      depthWrite: false,
      transparent: true,
    })
  );
  sprite.scale.set(1.25, 0.5, 1);
  sprite.renderOrder = 4;
  return sprite;
}

export function buildWorld(maxAnisotropy = 4, shadowMapSize = 1024): WorldRefs {
  const S = new THREE.Scene();
  S.background = new THREE.Color(0x9ccbf0);
  S.fog = new THREE.FogExp2(0x9ccbf0, 0.0021);

  const hemiLight = new THREE.HemisphereLight(0xf6fbff, 0x866e50, 0.94);
  S.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff8ec, 1.04);
  dirLight.position.set(-34, 54, 56);
  dirLight.target.position.set(-15, 0, 12);
  S.add(dirLight.target);
  dirLight.castShadow = true;
  Object.assign(dirLight.shadow.camera, {
    left: -68,
    right: 24,
    top: 64,
    bottom: -52,
    far: 185,
  });
  dirLight.shadow.mapSize.set(shadowMapSize, shadowMapSize);
  dirLight.shadow.bias = -0.0006;
  dirLight.shadow.normalBias = 0.05;
  S.add(dirLight);

  const matCache = new Map<number, THREE.MeshLambertMaterial>();
  const M = (c: number) => {
    let m = matCache.get(c);
    if (!m) {
      m = new THREE.MeshLambertMaterial({ color: c });
      matCache.set(c, m);
    }
    return m;
  };

  const stdCache = new Map<string, THREE.MeshStandardMaterial>();
  const MS = (c: number, roughness = 0.35, metalness = 0.25) => {
    const key = `${c}_${roughness}_${metalness}`;
    let m = stdCache.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color: c, roughness, metalness });
      stdCache.set(key, m);
    }
    return m;
  };

  const add = <T extends THREE.Object3D>(m: T, p?: THREE.Object3D, shadow = true): T => {
    m.castShadow = shadow;
    m.receiveShadow = true;
    (p || S).add(m);
    return m;
  };

  const B = (
    w: number,
    h: number,
    d: number,
    c: number,
    x: number,
    y: number,
    z: number,
    p?: THREE.Object3D,
    shadow = true
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c));
    m.position.set(x, y + h / 2, z);
    return add(m, p, shadow);
  };

  const Y = (
    r: number,
    h: number,
    c: number,
    x: number,
    y: number,
    z: number,
    p?: THREE.Object3D,
    shadow = true
  ) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 14), M(c));
    m.position.set(x, y + h / 2, z);
    return add(m, p, shadow);
  };

  const Sp = (r: number, c: number, x: number, y: number, z: number, sy?: number, shadow = true) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 7), M(c));
    m.position.set(x, y, z);
    m.scale.y = sy || 1;
    return add(m, undefined, shadow);
  };

  const Co = (r: number, h: number, c: number, x: number, y: number, z: number, shadow = false) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), M(c));
    m.position.set(x, y + h / 2, z);
    return add(m, undefined, shadow);
  };

  const doors: DoorData[] = [];
  const COL: Collider[] = [];
  const col = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    y0: number,
    y1: number,
    d?: DoorData
  ) => COL.push({ x0, x1, z0, z1, y0, y1, d });

  function mkLeaf(
    grp: DoorGroup,
    hx: number,
    hz: number,
    len: number,
    h: number,
    clr: number,
    base: number,
    delta: number,
    bars: boolean
  ): DoorData {
    const g = new THREE.Group();
    g.position.set(hx, 0, hz);
    g.rotation.y = base;
    g.userData.noMerge = true;
    S.add(g);
    if (bars) {
      B(len, 0.1, 0.1, clr, len / 2, h - 0.1, 0, g, false);
      B(len, 0.1, 0.1, clr, len / 2, 0.1, 0, g, false);
      for (let k = 0; k < Math.floor(len / 0.22); k++) {
        B(0.05, h - 0.2, 0.05, clr, 0.12 + k * 0.22, 0.1, 0, g, false);
      }
    } else {
      B(len, h, 0.08, clr, len / 2, 0, 0, g, true);
    }
    const hb = new THREE.Mesh(
      new THREE.BoxGeometry(len, h, 0.34),
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    hb.position.set(len / 2, h / 2, 0);
    g.add(hb);
    const d: DoorData = { g, base, delta, t: 0, target: 0, grp };
    g.userData.door = d;
    doors.push(d);
    const ex1 = hx + len * Math.cos(base);
    const ez1 = hz - len * Math.sin(base);
    col(
      Math.min(hx, ex1) - 0.12,
      Math.max(hx, ex1) + 0.12,
      Math.min(hz, ez1) - 0.12,
      Math.max(hz, ez1) + 0.12,
      0,
      h,
      d
    );
    return d;
  }

  // Horizon ground extension raised flush below playable slabs (-0.025) so map edges never show a cliff drop
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(460, 460),
    new THREE.MeshLambertMaterial({ color: 0x629640 })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.set(-15, -0.025, 8);
  outerGround.receiveShadow = true;
  outerGround.userData.keep = true;
  S.add(outerGround);

  // Terreno uniforme principal
  B(37.2, 0.3, 34, 0x6fa34a, 0.4, -0.3, 1, S, false);

  // Grade metálica nos fundos + muros brancos nas laterais
  {
    const gm = M(0x2b2f33);
    B(37.2, 0.08, 0.08, 0x2b2f33, 0.4, 2.1, -16, S, false);
    B(37.2, 0.08, 0.08, 0x2b2f33, 0.4, 0.15, -16, S, false);
    for (let x = -18; x <= 19; x += 3) B(0.14, 2.3, 0.14, 0x2b2f33, x, 0, -16, S, true);
    const n = 187;
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 1.95, 0.035), gm, n);
    im.castShadow = false;
    const o = new THREE.Object3D();
    col(-18.2, 19, -16.1, -15.9, 0, 2.3);
    for (let i = 0; i < n; i++) {
      o.position.set(-18.2 + i * 0.2, 1.125, -16);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    }
    im.computeBoundingSphere();
    S.add(im);
  }
  col(18.85, 19.15, -16, 56, 0, 2.4);
  col(18.85, 19.15, 59, 62, 0, 2.4);
  B(0.3, 2.4, 72, 0xf2f2f2, 19, 0, 20);
  B(0.3, 2.4, 3, 0xf2f2f2, 19, 0, 60.5);
  B(0.3, 0.4, 3, 0xf2f2f2, 19, 2, 57.5);
  mkLeaf('rua', 19, 56.05, 2.9, 2, 0x8a5a2b, -Math.PI / 2, -1.5, false);

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xa3d4f5,
    roughness: 0.14,
    metalness: 0.15,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Textura procedural de cortina fechada com pregas suaves para janelas das salas trancadas
  const curtainTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 192;
    const ctx = cv.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ddd4be';
      ctx.fillRect(0, 0, 256, 192);
      const folds = 10;
      const fw = 256 / folds;
      for (let i = 0; i < folds; i++) {
        const g = ctx.createLinearGradient(i * fw, 0, (i + 1) * fw, 0);
        g.addColorStop(0, '#afa48a');
        g.addColorStop(0.32, '#ebe4d3');
        g.addColorStop(0.68, '#d5cab1');
        g.addColorStop(1, '#9d9279');
        ctx.fillStyle = g;
        ctx.fillRect(i * fw, 0, fw + 0.5, 192);
      }
      // Sombra sutil do bandô superior e bainha inferior
      const topGrad = ctx.createLinearGradient(0, 0, 0, 26);
      topGrad.addColorStop(0, 'rgba(32, 26, 18, 0.42)');
      topGrad.addColorStop(1, 'rgba(32, 26, 18, 0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, 256, 26);

      const botGrad = ctx.createLinearGradient(0, 174, 0, 192);
      botGrad.addColorStop(0, 'rgba(32, 26, 18, 0)');
      botGrad.addColorStop(1, 'rgba(32, 26, 18, 0.24)');
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, 174, 256, 18);

      // Divisão central discreta das duas folhas fechadas da cortina
      ctx.fillStyle = 'rgba(42, 34, 22, 0.55)';
      ctx.fillRect(126.5, 0, 3, 192);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return tex;
  })();

  const curtainMat = new THREE.MeshStandardMaterial({
    map: curtainTex,
    roughness: 0.92,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const curtainBackingMat = new THREE.MeshLambertMaterial({
    color: 0x2a261f,
    side: THREE.DoubleSide,
  });
  const curtainRodMat = MS(0x5b3f24, 0.48, 0.2);

  function win(
    x: number,
    z: number,
    f: 'x' | 'z',
    w: number,
    outOffset = 0,
    curtainSide: -1 | 0 | 1 = 0
  ) {
    const y = 1.1;
    const h = 1.3;
    const t = 0.14;
    const bar = 0.065;
    const fx = f === 'x';
    const px = fx ? x + outOffset : x;
    const pz = fx ? z : z + outOffset;

    // Moldura vazada (peitoril, verga, laterais e travessa central) para permitir enxergar pelo vidro
    B(fx ? t : w, bar, fx ? w : t, 0x222a33, px, y, pz, S, false);
    B(fx ? t : w, bar, fx ? w : t, 0x222a33, px, y + h - bar, pz, S, false);
    const jambH = h - bar * 2;
    const halfSpan = (w - bar) / 2;
    B(
      fx ? t : bar,
      jambH,
      fx ? bar : t,
      0x222a33,
      px - (fx ? 0 : halfSpan),
      y + bar,
      pz - (fx ? halfSpan : 0),
      S,
      false
    );
    B(
      fx ? t : bar,
      jambH,
      fx ? bar : t,
      0x222a33,
      px + (fx ? 0 : halfSpan),
      y + bar,
      pz + (fx ? halfSpan : 0),
      S,
      false
    );
    B(
      fx ? t + 0.02 : 0.055,
      jambH,
      fx ? 0.055 : t + 0.02,
      0x222a33,
      px,
      y + bar,
      pz,
      S,
      false
    );

    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(fx ? 0.024 : w - bar * 2, jambH, fx ? w - bar * 2 : 0.024),
      glassMat
    );
    glass.position.set(px, y + h / 2, pz);
    glass.userData.keep = true;
    S.add(glass);

    // Cortina interna opaca fechada para janelas de salas trancadas (impede visão do interior inacabado)
    if (curtainSide !== 0) {
      const cw = w - bar * 1.1;
      const ch = jambH + 0.04;
      const innerOff = curtainSide * 0.095;
      const backOff = curtainSide * 0.125;

      const drape = new THREE.Mesh(
        new THREE.BoxGeometry(fx ? 0.022 : cw, ch, fx ? cw : 0.022),
        curtainMat
      );
      drape.position.set(px + (fx ? innerOff : 0), y + h / 2, pz + (fx ? 0 : innerOff));
      drape.userData.keep = true;
      S.add(drape);

      // Forro blackout fino atrás da cortina garantindo bloqueio total em qualquer ângulo
      const backing = new THREE.Mesh(
        new THREE.BoxGeometry(fx ? 0.012 : w - 0.04, h - 0.04, fx ? w - 0.04 : 0.012),
        curtainBackingMat
      );
      backing.position.set(px + (fx ? backOff : 0), y + h / 2, pz + (fx ? 0 : backOff));
      backing.userData.keep = true;
      S.add(backing);

      // Varão discreto no topo interno
      const rodOff = curtainSide * 0.115;
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, w + 0.08, 6),
        curtainRodMat
      );
      if (fx) {
        rod.rotation.x = Math.PI / 2;
      } else {
        rod.rotation.z = Math.PI / 2;
      }
      rod.position.set(px + (fx ? rodOff : 0), y + h - 0.04, pz + (fx ? 0 : rodOff));
      rod.userData.keep = true;
      S.add(rod);
    }
  }

  // Janelas da parede leste (2 salas trancadas ao fundo) — espaçadas sem cruzar divisória (z=0.4) nem canto sul (z=10)
  const eastLockedWinZs = [-7.4, -4.5, -1.6, 2.4, 5.3, 8.2];
  eastLockedWinZs.forEach((wz) => win(-6.2, wz, 'x', 1.8, 0, -1));
  [-5.95, -3.05, 0.4, 3.85, 6.75].forEach((az) =>
    B(0.5, 0.6, 0.9, 0xf5f5f5, -5.73, 1.9, az, S, false)
  );

  B(1.3, 2.2, 0.12, 0x5b3a1e, -8.9, 0, 10.52);
  B(2.4, 0.15, 1.4, 0x7a4a2a, -8.9, 2.5, 10.9);
  B(2, 0.15, 0.8, 0xbbbbbb, -8.9, 0, 10.9, S, false);
  [-41.6].forEach((x) => {
    B(1.3, 2.2, 0.12, 0x44546a, x, 0, 10.52);
    B(2.4, 0.15, 1.4, 0x7a4a2a, x, 2.5, 10.9);
    B(2, 0.15, 0.8, 0xbbbbbb, x, 0, 10.9, S, false);
  });
  Y(0.05, 5.5, 0xaaaaaa, -4.5, 0, 11.2);
  B(1, 0.6, 0.04, 0x2e7d32, -4, 4.6, 11.2, S, false);
  B(0.4, 0.3, 0.05, 0xffd600, -4, 4.75, 11.2, S, false);

  // Ampliação: terreno até X -64, grade nos fundos e escola maior
  B(30.3, 0.3, 34, 0x6fa34a, -33.35, -0.3, 1, S, false);
  B(67.5, 0.3, 20, 0x6fa34a, -14.75, -0.3, 28, S, false);
  {
    const gm = M(0x2b2f33);
    [
      [9.9, -43.55],
      [17.2, -26.8],
    ].forEach(([w, x]) => {
      B(w, 0.08, 0.08, 0x2b2f33, x, 2.1, -16);
      B(w, 0.08, 0.08, 0x2b2f33, x, 0.15, -16);
    });
    for (let x = -21; x >= -48; x -= 3) {
      if (x !== -36) B(0.14, 2.3, 0.14, 0x2b2f33, x, 0, -16);
    }
    const n = 152;
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 1.95, 0.035), gm, n);
    const o = new THREE.Object3D();
    col(-48.5, -38.6, -16.1, -15.9, 0, 2.3);
    col(-35.4, -18.2, -16.1, -15.9, 0, 2.3);
    for (let i = 0; i < n; i++) {
      const x = -48.5 + i * 0.2;
      o.position.set(x, 1.125, -16);
      o.scale.setScalar(x > -38.6 && x < -35.4 ? 0 : 1);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    }
    im.computeBoundingSphere();
    S.add(im);
  }

  const FT = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    c1: number,
    c2: number
  ) => {
    const cv = document.createElement('canvas');
    cv.width = 64;
    cv.height = 64;
    const g = cv.getContext('2d');
    if (g) {
      g.fillStyle = '#' + c1.toString(16).padStart(6, '0');
      g.fillRect(0, 0, 64, 64);
      g.strokeStyle = '#' + c2.toString(16).padStart(6, '0');
      g.lineWidth = 3;
      g.strokeRect(0, 0, 64, 64);
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAnisotropy;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(w / 1.2, d / 1.2);
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshLambertMaterial({ map: t })
    );
    m.position.set(x, y + h / 2, z);
    return add(m);
  };

  // Extensão da grade metálica dos fundos atrás das salas oeste (-64.5 .. -48.5)
  {
    const gm = M(0x2b2f33);
    B(16.0, 0.08, 0.08, 0x2b2f33, -56.5, 2.1, -16, S, false);
    B(16.0, 0.08, 0.08, 0x2b2f33, -56.5, 0.15, -16, S, false);
    for (let x = -51; x >= -63; x -= 3) B(0.14, 2.3, 0.14, 0x2b2f33, x, 0, -16);
    const nExt = 81;
    const imExt = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 1.95, 0.035), gm, nExt);
    const oExt = new THREE.Object3D();
    col(-64.5, -48.5, -16.1, -15.9, 0, 2.3);
    for (let i = 0; i < nExt; i++) {
      oExt.position.set(-64.5 + i * 0.2, 1.125, -16);
      oExt.updateMatrix();
      imExt.setMatrixAt(i, oExt.matrix);
    }
    imExt.computeBoundingSphere();
    S.add(imExt);
  }

  // Ampliação oeste do gramado alinhada exatamente em x = -48.5 (sem sobreposição)
  B(16.0, 0.3, 34.0, 0x6fa34a, -56.5, -0.3, 1.0, S, false);

  {
    const H = 3;
    const t = 0.4;
    const xa = -48.5;
    const xb = -6;
    const za = -9.6;
    const zb = 10.4;
    const c0 = -1.6;
    const c1 = 2.4;
    const wc = 0xb85c42;
    const wi = 0xe9e1d1;
    const gx0 = -21.3;
    const gx1 = -20.1;
    const G: [number, number][] = [
      [-47.5, -45.2],
      [-21.3, -20.1],
    ];
    const EB = (x0: number, x1: number, z0: number, z1: number, h: number, y: number, c: number) => {
      if (x1 - x0 < 0.01 || z1 - z0 < 0.01) return null;
      if (c === wc || c === wi) col(x0, x1, z0, z1, y, y + h);
      return B(x1 - x0, h, z1 - z0, c, (x0 + x1) / 2, y, (z0 + z1) / 2);
    };
    const wallWithWindows = (
      fixed0: number,
      fixed1: number,
      wallAxis: 'z' | 'x',
      spanStart: number,
      spanEnd: number,
      centers: number[],
      winW = 1.8,
      color = wc,
      yLo = 1.1,
      yHi = 2.4
    ) => {
      // wallAxis === 'z' => spans along X (fixed Z range fixed0..fixed1)
      // wallAxis === 'x' => spans along Z (fixed X range fixed0..fixed1)
      const sorted = [...centers]
        .filter((c) => c - winW / 2 >= spanStart + 0.02 && c + winW / 2 <= spanEnd - 0.02)
        .sort((a, b) => a - b);
      let cur = spanStart;
      const emitSeg = (a: number, b: number, h: number, y: number) => {
        if (b - a < 0.01) return;
        if (wallAxis === 'z') EB(a, b, fixed0, fixed1, h, y, color);
        else EB(fixed0, fixed1, a, b, h, y, color);
      };
      sorted.forEach((c) => {
        const w0 = c - winW / 2;
        const w1 = c + winW / 2;
        emitSeg(cur, w0, H, 0);
        emitSeg(w0, w1, yLo, 0);
        emitSeg(w0, w1, H - yHi, yHi);
        cur = w1;
      });
      emitSeg(cur, spanEnd, H, 0);
    };

    FT(42.5, 0.1, 20, -27.25, 0.006, 0.4, 0xdcd0b8, 0xb9ad94);
    const corrEnd = -15.89;
    FT(corrEnd - xa, 0.11, c1 - c0, (xa + corrEnd) / 2, 0.012, (c0 + c1) / 2, 0xc3c9ca, 0x9fa6a8);
    (
      [
        [0.894, 0.006, 0xf0eee6],
        [0.3, 2.66, 0xf4c542],
      ] as [number, number, number][]
    ).forEach(([h, y, c]) => {
      EB(xa - 0.05, xb + 0.05, za - 0.05, za, h, y, c);
      (y < 1
        ? [
            [xa - 0.05, G[0][0]],
            [G[0][1], G[1][0]],
            [G[1][1], xb + 0.05],
          ]
        : [[xa - 0.05, xb + 0.05]]
      ).forEach(([a, b]) => EB(a, b, zb, zb + 0.05, h, y, c));
      // Friso oeste principal encerra em z = -1.75 (antes do nicho do corredor)
      EB(xa - 0.05, xa, za, c0 - 0.15, h, y, c);
      EB(xb, xb + 0.05, za, zb, h, y, c);
    });

    // Parede Norte com recortes reais alinhados aos cômodos (sem cruzar divisórias em -38.6, -31.03 e -15.89)
    const northWinXs = [-45.2, -41.6, -36.3, -33.2, -28.8, -25.6, -22.4, -19.2, -13.2, -9.6];
    wallWithWindows(za, za + t, 'z', xa, xb, northWinXs, 1.8, wc);

    // Parede Sul com recortes reais alinhados às salas e livres da porta azul (-21.3..-20.1) e divisórias
    const southWinXsLeft = [-36.2, -28.8, -25.6, -22.6];
    const southWinXsRight = [-18.1, -12.8];
    EB(xa, -47.5, zb - t, zb, H, 0, wc);
    EB(-47.5, -45.2, zb - t, zb, H - 2.2, 2.2, wc);
    wallWithWindows(zb - t, zb, 'z', -45.2, gx0, southWinXsLeft, 1.8, wc);
    EB(gx0, gx1, zb - t, zb, H - 2.2, 2.2, wc);
    wallWithWindows(zb - t, zb, 'z', gx1, xb, southWinXsRight, 1.8, wc);

    // Parede Oeste principal até a parede norte do nicho (z = -1.75) e Parede Leste com janelas reais alinhadas
    const westWinZs = [-7.5, -4.3];
    wallWithWindows(xa, xa + t, 'x', za + t, c0 - 0.15, westWinZs, 1.8, wc);
    wallWithWindows(xb - t, xb, 'x', za + t, zb - t, eastLockedWinZs, 1.8, wc);

    // Divisória interna da Coordenação de Pátio (janela plana grande + portinha do lado)
    EB(xa, xa + t, 2.4, 3.2, H, 0, wi);
    EB(xa, xa + t, 3.2, 7.4, 0.95, 0, wi);
    EB(xa, xa + t, 3.2, 7.4, H - 2.35, 2.35, wi);
    EB(xa, xa + t, 7.4, 8.1, H, 0, wi);
    EB(xa, xa + t, 8.1, 9.3, H - 2.2, 2.2, wi);
    EB(xa, xa + t, 9.3, 10.0, H, 0, wi);

    // Balcão e Janela Plana Grande de atendimento (z = 3.2 .. 7.4) sem sobreposição nos cantos
    B(0.58, 0.07, 4.26, 0x8a5a2b, -48.3, 0.95, 5.3, S, false);
    B(0.08, 0.06, 4.2, 0x222a33, -48.3, 1.02, 5.3, S, false);
    B(0.08, 0.06, 4.2, 0x222a33, -48.3, 2.29, 5.3, S, false);
    B(0.08, 1.21, 0.07, 0x222a33, -48.3, 1.08, 3.24, S, false);
    B(0.08, 1.21, 0.07, 0x222a33, -48.3, 1.08, 7.36, S, false);
    const coordGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 1.21, 4.06),
      new THREE.MeshStandardMaterial({
        color: 0xa3d4f5,
        roughness: 0.12,
        metalness: 0.2,
        transparent: true,
        opacity: 0.34,
      })
    );
    coordGlass.position.set(-48.3, 1.68, 5.3);
    coordGlass.userData.keep = true;
    S.add(coordGlass);

    // Coordenação de Pátio (x = -54.5 .. -48.5, z = 2.4 .. 10.4) — fechada a oeste
    const cx0 = -54.5;
    FT(6.0, 0.1, 8.0, -51.5, 0.006, 6.4, 0xdcd0b8, 0xb9ad94);
    EB(cx0, xa, 2.4, 2.8, H, 0, wc);
    wallWithWindows(10.0, 10.4, 'z', cx0, xa, [-51.5], 1.8, wc);
    EB(cx0, cx0 + t, 2.8, 10.0, H, 0, wc);

    // Nicho afundado no fim oeste do corredor ao lado da Coordenação (x = -48.5 -> -50.5, z = -1.6 .. 2.4)
    const rxRec = -50.5;
    const bxWest = -60.5;
    FT(2.0, 0.11, c1 - c0, -49.5, 0.012, 0.4, 0xc3c9ca, 0x9fa6a8);
    B(2.0, 0.06, c1 - c0, 0xe9e1d1, -49.5, 2.94, 0.4, S, false);
    // Parede lateral norte do recuo do corredor (em vermelho)
    EB(rxRec, xa + t, c0 - 0.15, c0 + 0.15, H, 0, wc);
    // Parede vermelha recuada em x = -50.5 com 2 portas trancadas lado a lado (z = -0.45 dir e +1.45 esq)
    EB(rxRec, rxRec + t, c0 + 0.15, -1.15, H, 0, wc);
    EB(rxRec, rxRec + t, -1.15, 0.25, H - 2.4, 2.4, wc);
    EB(rxRec, rxRec + t, 0.25, 0.75, H, 0, wc);
    EB(rxRec, rxRec + t, 0.75, 2.15, H - 2.4, 2.4, wc);
    EB(rxRec, rxRec + t, 2.15, c1, H, 0, wc);

    // Duas salas grandes trancadas atrás das 2 portas do nicho (x = -60.5 .. -50.5) com janelas reais ao fundo
    FT(10.0, 0.1, 8.0, -55.5, 0.006, -1.6, 0xdcd0b8, 0xb9ad94);
    FT(6.0, 0.1, 4.0, -57.5, 0.006, 4.4, 0xdcd0b8, 0xb9ad94);
    EB(bxWest, rxRec + t, -5.6, -5.2, H, 0, wc);
    EB(rxRec, rxRec + t, -5.2, c0 - 0.15, H, 0, wc);
    EB(bxWest, cx0, 6.0, 6.4, H, 0, wc);
    wallWithWindows(bxWest, bxWest + t, 'x', -5.2, 6.0, [-3.6, -1.3, 1.9, 4.3], 1.6, wc);
    // Divisória interna separando as duas salas grandes ao fundo
    EB(bxWest + t, rxRec, 0.35, 0.65, H, 0, wi);

    (
      [
        [0.894, 0.006, 0xf0eee6],
        [0.3, 2.66, 0xf4c542],
      ] as [number, number, number][]
    ).forEach(([h, y, c]) => {
      // Frisos externos da Coordenação (sem invadir cantos)
      EB(cx0, xa, 10.4, 10.45, h, y, c);
      EB(cx0 - 0.05, cx0, 6.4, 10.45, h, y, c);
      // Frisos externos das 2 salas grandes atrás do nicho
      EB(bxWest - 0.05, rxRec + t + 0.05, -5.65, -5.6, h, y, c);
      EB(rxRec + t, rxRec + t + 0.05, -5.6, c0 - 0.15, h, y, c);
      EB(bxWest - 0.05, bxWest, -5.6, 6.45, h, y, c);
      EB(bxWest, cx0, 6.4, 6.45, h, y, c);
    });
    // Portinha azul da Coordenação de Pátio (swing para dentro no -X)
    mkLeaf('esc', -48.3, 8.1, 1.2, 2.2, 0x2f5f9e, -Math.PI / 2, -1.45, false);

    const cw = (z: number, gs: [number, number, boolean?][], endX = -16.04) => {
      let p = xa + t;
      gs
        .sort((a, b) => a[0] - b[0])
        .forEach(([a, b, o]) => {
          if (a > p) EB(p, a, z - 0.15, z + 0.15, H, 0, wi);
          if (!o) EB(a, b, z - 0.15, z + 0.15, H - 2.4, 2.4, wi);
          p = b;
        });
      if (p < endX) EB(p, endX, z - 0.15, z + 0.15, H, 0, wi);
    };
    const dr = (c: number): [number, number] => [c - 0.7, c + 0.7];
    // Parede do corredor termina em -15.89; Salas 1 e 2 com apenas UMA porta cada, alinhadas à porta azul (-20.7)
    cw(c0, [-43.35, -34.8, -20.7].map(dr));
    cw(c1, [[xa + t, -44.75, true], ...[-41.6, -34.8, -20.7].map(dr)]);
    const n0 = za + t;
    const n1 = c0 - 0.15;
    const s0 = c1 + 0.15;
    const s1 = zb - t;
    // Salas 1 e 2 ampliadas (-31.03 até -15.89 sem divisória central em -23.46)
    [-38.6, -31.03].forEach((x) => EB(x - 0.15, x + 0.15, n0, n1, H, 0, wi));
    [-44.6, -38.6, -31.03].forEach((x) =>
      EB(x - 0.15, x + 0.15, s0, s1, H, 0, wi)
    );
    // Parede transversal no fim do corredor (x = -15.89) com 2 portas de frente (-0.6 e +1.4)
    EB(-16.04, -15.74, n0, -1.3, H, 0, wi);
    EB(-16.04, -15.74, -1.3, 0.1, H - 2.4, 2.4, wi);
    EB(-16.04, -15.74, 0.1, 0.7, H, 0, wi);
    EB(-16.04, -15.74, 0.7, 2.1, H - 2.4, 2.4, wi);
    EB(-16.04, -15.74, 2.1, s1, H, 0, wi);
    // Divisória central separando as 2 últimas salas no fundo (-15.74 até -6.4)
    EB(-15.74, xb - t, 0.25, 0.55, H, 0, wi);
  }

  // Portas trancadas (não abrem) nas salas vazias e no nicho oeste do corredor
  const lockedDoors: LockedDoorRef[] = [];
  {
    const addLockedDoor = (cx: number, cz: number, rotated = false) => {
      const doorGrp = new THREE.Group();
      doorGrp.position.set(cx, 0, cz);
      if (rotated) {
        doorGrp.rotation.y = Math.PI / 2;
      }

      const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.38, 2.38, 0.09), M(0x5b3a1e));
      leaf.position.y = 1.19;
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      leaf.userData.keep = true;

      const knobFront = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), MS(0xd4a017, 0.3, 0.7));
      knobFront.position.set(0.52, 1.05, 0.07);
      knobFront.userData.keep = true;
      const knobBack = knobFront.clone();
      knobBack.position.z = -0.07;

      const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.11), MS(0x94a3b8, 0.4, 0.6));
      lockPlate.position.set(0.52, 1.02, 0);
      lockPlate.userData.keep = true;

      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 2.38, 0.32),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hit.position.y = 1.19;
      hit.userData.lockedDoor = lockedDoors.length;

      doorGrp.add(leaf, knobFront, knobBack, lockPlate, hit);
      S.add(doorGrp);

      if (rotated) {
        col(cx - 0.14, cx + 0.14, cz - 0.7, cz + 0.7, 0, 2.4);
      } else {
        col(cx - 0.7, cx + 0.7, cz - 0.14, cz + 0.14, 0, 2.4);
      }
      lockedDoors.push({ x: cx, z: cz });
    };

    // Salas vazias laterais + 2 últimas salas no fundo leste + 2 portas no nicho oeste do corredor
    [-43.35, -34.8].forEach((cx) => addLockedDoor(cx, -1.6));
    [-41.6, -34.8].forEach((cx) => addLockedDoor(cx, 2.4));
    [-0.6, 1.4].forEach((cz) => addLockedDoor(-15.89, cz, true));
    [-0.45, 1.45].forEach((cz) => addLockedDoor(-50.3, cz, true));
  }

  const telhado = new THREE.Group();
  S.add(telhado);
  {
    const r1 = B(43.8, 0.2, 11.1, 0xa9a9a2, -27.25, 3.57, 5.91);
    r1.rotation.x = 0.114;
    const r2 = B(43.8, 0.2, 11.1, 0xa9a9a2, -27.25, 3.57, -5.11);
    r2.rotation.x = -0.114;
    // Telhados planos ajustados sem tocar o beiral de r1/r2 em x = -49.15
    const rCoord = B(5.55, 0.22, 8.3, 0xa9a9a2, -51.925, 2.98, 6.4);
    const rRearNorth = B(10.55, 0.22, 8.4, 0xa9a9a2, -55.425, 2.98, -1.6);
    const rRearSouth = B(6.2, 0.22, 4.0, 0xa9a9a2, -57.6, 2.98, 4.6);
    telhado.add(r1, r2, rCoord, rRearNorth, rRearSouth);
  }
  const sh2 = new THREE.Shape();
  sh2.moveTo(-10, 0);
  sh2.lineTo(10, 0);
  sh2.lineTo(0, 1.3);
  const g2 = new THREE.Mesh(
    new THREE.ExtrudeGeometry(sh2, { depth: 0.25, bevelEnabled: false }),
    M(0xb85c42)
  );
  g2.rotation.y = Math.PI / 2;
  g2.position.set(-48.6, 3, 0.4);
  add(g2, telhado);
  const g3 = g2.clone();
  g3.position.set(-6.15, 3, 0.4);
  add(g3, telhado);

  // Janelas norte: abertas na Sala 1 (-28.8..-19.2) e com cortina interna (+Z) nas salas trancadas
  [-45.2, -41.6, -36.3, -33.2, -13.2, -9.6].forEach((wx) => win(wx, -9.4, 'z', 1.8, 0, 1));
  [-28.8, -25.6, -22.4, -19.2].forEach((wx) => win(wx, -9.4, 'z', 1.8, 0, 0));
  // Janelas sul: abertas na Sala 2 (-28.8..-18.1) e com cortina interna (-Z) nas salas trancadas
  [-36.2, -12.8].forEach((wx) => win(wx, 10.2, 'z', 1.8, 0, -1));
  [-28.8, -25.6, -22.6, -18.1].forEach((wx) => win(wx, 10.2, 'z', 1.8, 0, 0));
  // Janelas oeste das salas trancadas com cortina interna (+X)
  [-7.5, -4.3].forEach((wz) => win(-48.3, wz, 'x', 1.8, 0, 1));
  // Janela da Coordenação de Pátio (aberta e mobiliada)
  win(-51.5, 10.2, 'z', 1.8, 0, 0);
  // Janelas dos fundos oeste (2 salas grandes trancadas) com cortina interna (+X)
  [-3.6, -1.3, 1.9, 4.3].forEach((wz) => win(-60.3, wz, 'x', 1.6, 0, 1));

  B(1.3, 2.2, 0.12, 0x5b3a1e, -31.7, 0, 10.52);
  B(2.4, 0.15, 1.4, 0x7a4a2a, -31.7, 2.5, 10.9);
  B(2, 0.15, 0.8, 0xbbbbbb, -31.7, 0, 10.9, S, false);
  B(2.4, 0.15, 1.4, 0x7a4a2a, -20.7, 2.5, 10.9);
  B(2, 0.15, 0.8, 0xbbbbbb, -20.7, 0, 10.9, S, false);
  B(1.6, 0.04, 6, 0xcfc7b0, -20.7, 0.008, 13.4, S, false);

  // Construções sem telhado (Banheiro + Construção)
  function wall(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    gaps: [number, number, 'w' | 'd'][],
    insetEnds?: boolean
  ) {
    const hz = Math.abs(z1 - z0) < 0.01;
    const len = hz ? x1 - x0 : z1 - z0;
    const shouldInset = insetEnds ?? !hz;
    const H = 2.8;
    const c = 0xbdb9ae;
    const seg = (a: number, b: number, y: number, h: number) => {
      if (b - a < 0.01) return;
      if (hz) col(x0 + a, x0 + b, z0 - 0.15, z0 + 0.15, y, y + h);
      else col(x0 - 0.15, x0 + 0.15, z0 + a, z0 + b, y, y + h);
      const va = shouldInset && a <= 0.001 ? a + 0.152 : a;
      const vb = shouldInset && b >= len - 0.001 ? b - 0.152 : b;
      if (vb - va < 0.01) return;
      const vm = (va + vb) / 2;
      const vl = vb - va;
      if (hz) B(vl, h, 0.3, c, x0 + vm, y, z0);
      else B(0.3, h, vl, c, x0, y, z0 + vm);
    };
    let p = 0;
    gaps.forEach(([g, w, k]) => {
      seg(p, g - w / 2, 0, H);
      if (k === 'd') seg(g - w / 2, g + w / 2, 2.1, H - 2.1);
      else {
        seg(g - w / 2, g + w / 2, 0, 0.9);
        seg(g - w / 2, g + w / 2, 2.1, H - 2.1);
      }
      p = g + w / 2;
    });
    seg(p, len, 0, H);
  }

  B(15.3, 0.12, 13.3, 0xd6d2c8, -31.5, 0.006, 23.5, S, false);
  wall(-39, 17, -24, 17, [
    [3.5, 1.6, 'w'],
    [11.5, 1.6, 'w'],
  ]);
  wall(-39, 30, -24, 30, [
    [3.5, 1.6, 'w'],
    [7.5, 1.4, 'd'],
    [11.5, 1.6, 'w'],
  ]);
  wall(-39, 17, -39, 30, [[6.5, 1.6, 'w']]);
  wall(-24, 17, -24, 30, [[6.5, 1.6, 'w']]);
  wall(-34, 17, -34, 30, [[5, 1.2, 'd']]);
  wall(-34, 23.5, -24, 23.5, [[5, 1.2, 'd']], true);

  B(24.5, 0.05, 7.5, 0xd6d2c8, -26.75, 0.006, 38.25, S, false);
  wall(-39, 34.5, -14.5, 34.5, [
    [6, 1.6, 'w'],
    [18.4, 1.6, 'w'],
  ]);
  wall(-39, 42, -14.5, 42, [
    [2.5, 1.4, 'w'],
    [6, 1.4, 'd'],
    [14, 1.6, 'w'],
    [18.4, 1.4, 'd'],
  ]);
  wall(-39, 34.5, -39, 42, [[3.5, 1.4, 'd']]);
  wall(-14.5, 34.5, -14.5, 42, [[3.5, 1.6, 'w']]);
  B(5.2, 0.04, 2, 0xcfc7b0, -41.5, 0.008, 38, S, false);

  // Salas principais ampliadas (Sala 1 e Sala 2) + Quadros interativos + Painéis de Exposição
  const chalkCanvas = document.createElement('canvas');
  chalkCanvas.width = 768;
  chalkCanvas.height = 256;
  const chalkCtx = chalkCanvas.getContext('2d');
  const chalkTexture = new THREE.CanvasTexture(chalkCanvas);
  chalkTexture.colorSpace = THREE.SRGBColorSpace;
  chalkTexture.anisotropy = maxAnisotropy;

  const updateChalkboardText = (text: string) => {
    if (!chalkCtx) return;
    chalkCtx.fillStyle = '#1d3b29';
    chalkCtx.fillRect(0, 0, 768, 256);
    chalkCtx.strokeStyle = '#335940';
    chalkCtx.lineWidth = 4;
    chalkCtx.strokeRect(10, 10, 748, 236);

    chalkCtx.fillStyle = '#f2f7ec';
    chalkCtx.textAlign = 'center';
    chalkCtx.textBaseline = 'middle';
    const rawLines = (text || 'Horta Escolar 3D')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 4);
    const lines = rawLines.length > 0 ? rawLines : ['Horta Escolar 3D'];
    const lineHeight = lines.length > 2 ? 46 : 56;
    const startY = 128 - ((lines.length - 1) * lineHeight) / 2;
    lines.forEach((line, idx) => {
      chalkCtx.font =
        idx === 0
          ? 'bold 34px "Plus Jakarta Sans", Arial, sans-serif'
          : '600 26px "Plus Jakarta Sans", Arial, sans-serif';
      chalkCtx.fillText(line.slice(0, 42), 384, startY + idx * lineHeight);
    });
    chalkTexture.needsUpdate = true;
  };
  updateChalkboardText('Horta Escolar 3D\nBem-vindos à nossa escola!');

  const chalkboards: ChalkboardRef[] = [];
  const chalkFaceMat = new THREE.MeshBasicMaterial({
    map: chalkTexture,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const seatSpots: SeatSpot[] = [];

  const sala = (xr: number, zc: number, zs: number[], roomName: string, idx: number) => {
    // Lousa grande interativa com textura dinâmica
    const boardX = xr - 0.21;
    B(0.05, 1.26, 4.6, 0x1b3625, boardX, 0.98, zc, S, false);
    B(0.08, 0.06, 4.72, 0xd9d4c4, boardX - 0.015, 0.92, zc, S, false);
    B(0.08, 0.06, 4.72, 0xd9d4c4, boardX - 0.015, 2.24, zc, S, false);

    const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(4.45, 1.18), chalkFaceMat);
    boardFace.rotation.y = -Math.PI / 2;
    boardFace.position.set(boardX - 0.036, 1.61, zc);
    boardFace.userData.keep = true;
    boardFace.userData.chalkboard = idx;
    S.add(boardFace);
    chalkboards.push({ x: boardX - 0.4, z: zc, roomName });

    // Mesa do professor ampliada
    B(0.75, 0.06, 1.85, 0x8a5a2b, xr - 1.15, 0.72, zc, S, true);
    B(0.06, 0.72, 1.7, 0x6b6b6b, xr - 1.15, 0, zc, S, false);

    // 5 fileiras amplas de carteiras e cadeiras pela sala inteira
    for (let k = 0; k < 5; k++) {
      const x = xr - 2.95 - 2.15 * k;
      zs.forEach((z) => {
        B(0.62, 0.06, 1.24, 0xc58b4e, x, 0.66, z, S, false);
        B(0.52, 0.66, 0.05, 0x777777, x, 0, z - 0.56, S, false);
        B(0.52, 0.66, 0.05, 0x777777, x, 0, z + 0.56, S, false);
        B(0.44, 0.05, 0.44, 0x2f6fb5, x - 0.64, 0.4, z, S, false);
        B(0.05, 0.42, 0.44, 0x2f6fb5, x - 0.84, 0.45, z, S, false);
        [-0.17, 0.17].forEach((a) =>
          [-0.17, 0.17].forEach((b) => B(0.04, 0.4, 0.04, 0x555555, x - 0.64 + a, 0, z + b, S, false))
        );
        seatSpots.push({ x: x - 0.64, z, yaw: Math.PI / 2 });
      });
    }
  };
  sala(-15.89, -5.5, [-8.1, -6.5, -4.9, -3.3], 'Sala 1', 0);
  sala(-15.89, 6.3, [3.9, 5.5, 7.1, 8.7], 'Sala 2', 1);

  // Mobília da Coordenação de Pátio (caminho central livre para o nicho das portas dos fundos)
  {
    B(0.85, 0.06, 2.6, 0x8a5a2b, -50.3, 0.72, 5.3, S, true);
    B(0.7, 0.72, 2.4, 0x6b6b6b, -50.3, 0, 5.3, S, false);
    col(-50.85, -49.75, 3.9, 6.7, 0, 0.85);
    // Monitor e teclado na mesa da Coordenação
    B(0.06, 0.38, 0.56, 0x1e293b, -50.28, 0.84, 5.15, S, false);
    B(0.16, 0.08, 0.18, 0x334155, -50.28, 0.78, 5.15, S, false);
    B(0.18, 0.03, 0.44, 0x475569, -50.56, 0.78, 5.15, S, false);
    // Cadeira do coordenador
    B(0.46, 0.05, 0.46, 0x1e3a8a, -51.45, 0.42, 5.3, S, false);
    B(0.05, 0.46, 0.46, 0x1e3a8a, -51.66, 0.46, 5.3, S, false);
    Y(0.04, 0.42, 0x334155, -51.45, 0, 5.3, S, false);
    seatSpots.push({ x: -51.45, z: 5.3, yaw: Math.PI / 2 });
    // Armário de arquivos encostado na parede norte
    B(1.4, 1.55, 0.72, 0x64748b, -52.6, 0, 3.25, S, true);
    col(-53.35, -51.85, 2.85, 3.65, 0, 1.6);
    // Banco de espera encostado na parede sul
    B(2.1, 0.44, 0.55, 0x8a5a2b, -52.5, 0, 9.45, S, true);
    col(-53.6, -51.4, 9.1, 9.8, 0, 0.55);
    seatSpots.push({ x: -52.5, z: 9.45, yaw: 0 });
  }

  // Painéis da Exposição dentro das Salas 1 (4 molduras com fotos do 1º B Agro) e 2 (1 moldura com a foto da turma)
  const exhibitionBoards: ExhibitionBoardRef[] = [];
  const exhibitionFaceSlots = new Map<
    string,
    {
      faceMat: THREE.MeshBasicMaterial;
      blankTex: THREE.CanvasTexture;
      customTex: THREE.Texture | null;
      currentUrl: string | null;
      loadToken: number;
      cvW: number;
      cvH: number;
    }
  >();
  {
    const exCoordsById: Record<
      string,
      { x: number; y: number; z: number; ry: number; w?: number; h?: number; cvW?: number; cvH?: number }
    > = {
      // Sala 1 (1º B Agro) — 2 molduras horizontais na parede contínua do corredor (livres da porta em -20.7)
      'proj-pneus': { x: -27.2, y: 1.6, z: -1.79, ry: Math.PI },
      'proj-compostagem': { x: -24.1, y: 1.6, z: -1.79, ry: Math.PI },
      // Sala 1 (1º B Agro) — 2 molduras verticais na parede do fundo ajustadas às fotos em pé
      'proj-sala1-3': { x: -30.84, y: 1.58, z: -6.7, ry: Math.PI / 2, w: 0.96, h: 1.54, cvW: 540, cvH: 920 },
      'proj-sala1-4': { x: -30.84, y: 1.58, z: -4.2, ry: Math.PI / 2, w: 0.96, h: 1.54, cvW: 540, cvH: 920 },
      // Sala 2 (1º A Agro) — moldura única centralizada na parede do fundo com a foto conjunta
      'proj-irrigacao': { x: -30.84, y: 1.6, z: 6.3, ry: Math.PI / 2, w: 2.4, h: 1.35, cvW: 1152, cvH: 648 },
    };

    EXHIBITION_PROJECTS.forEach((proj, idx) => {
      const pos = exCoordsById[proj.id];
      if (!pos) return;
      const fw = pos.w ?? 2.1;
      const fh = pos.h ?? 1.15;
      const cvW = pos.cvW ?? 1024;
      const cvH = pos.cvH ?? 560;
      const g = new THREE.Group();
      g.position.set(pos.x, pos.y, pos.z);
      g.rotation.y = pos.ry;

      const frame = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.05), M(0x4a3520));
      frame.userData.keep = true;

      const cv = document.createElement('canvas');
      cv.width = Math.round(cvW / 2);
      cv.height = Math.round(cvH / 2);
      const ctx = cv.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#f8faf5';
        ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.strokeStyle = '#d4dec9';
        ctx.lineWidth = 6;
        ctx.strokeRect(10, 10, cv.width - 20, cv.height - 20);
      }

      const blankTex = new THREE.CanvasTexture(cv);
      blankTex.colorSpace = THREE.SRGBColorSpace;
      blankTex.anisotropy = maxAnisotropy;
      const faceMat = new THREE.MeshBasicMaterial({
        map: blankTex,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const face = new THREE.Mesh(new THREE.PlaneGeometry(fw - 0.12, fh - 0.11), faceMat);
      face.position.z = 0.036;
      face.userData.keep = true;
      face.userData.exhibitionId = proj.id;

      g.add(frame, face);
      S.add(g);
      exhibitionFaceSlots.set(proj.id, {
        faceMat,
        blankTex,
        customTex: null,
        currentUrl: null,
        loadToken: 0,
        cvW,
        cvH,
      });
      exhibitionBoards.push({
        id: proj.id,
        title: `Quadro ${idx + 1}`,
        room: proj.room,
        x: pos.x,
        z: pos.z,
      });
    });
  }

  const updateExhibitionImage = (id: string, dataUrl: string | null) => {
    const slot = exhibitionFaceSlots.get(id);
    if (!slot) return;
    const normalized = dataUrl && dataUrl.trim().length > 0 ? dataUrl : null;
    if (slot.currentUrl === normalized) return;
    slot.currentUrl = normalized;
    const token = ++slot.loadToken;

    if (!normalized) {
      if (slot.customTex) {
        slot.customTex.dispose();
        slot.customTex = null;
      }
      slot.faceMat.map = slot.blankTex;
      slot.faceMat.needsUpdate = true;
      return;
    }

    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const slotNow = exhibitionFaceSlots.get(id);
      if (!slotNow || slotNow.loadToken !== token) return;
      const cv = document.createElement('canvas');
      cv.width = slotNow.cvW;
      cv.height = slotNow.cvH;
      const ctx = cv.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#f5f1e6';
        ctx.fillRect(0, 0, cv.width, cv.height);
        const pad = 12;
        const innerW = cv.width - pad * 2;
        const innerH = cv.height - pad * 2;
        const scale = Math.min(innerW / Math.max(1, img.width), innerH / Math.max(1, img.height));
        const dw = img.width * scale;
        const dh = img.height * scale;
        const dx = (cv.width - dw) / 2;
        const dy = (cv.height - dh) / 2;
        ctx.drawImage(img, dx, dy, dw, dh);
        ctx.strokeStyle = '#d6cdb8';
        ctx.lineWidth = 4;
        ctx.strokeRect(pad - 2, pad - 2, innerW + 4, innerH + 4);
      }
      const nextTex = new THREE.CanvasTexture(cv);
      nextTex.colorSpace = THREE.SRGBColorSpace;
      nextTex.anisotropy = maxAnisotropy;
      if (slotNow.customTex) {
        slotNow.customTex.dispose();
      }
      slotNow.customTex = nextTex;
      slotNow.faceMat.map = nextTex;
      slotNow.faceMat.needsUpdate = true;
    };
    img.src = normalized;
  };

  // Preenche automaticamente as molduras padrão das Salas 1 (1º B Agro) e 2 (1º A Agro) com fotos reais
  Object.entries(DEFAULT_EXHIBITION_IMAGES).forEach(([id, url]) => {
    updateExhibitionImage(id, url);
  });

  // Mini quadra descoberta
  {
    const cx = -36.5;
    const cz = -33;
    B(10, 0.07, 20, 0xb5553a, cx, 0.008, cz, S, false);
    [
      [9.6, 0.1, 0, -9.6],
      [9.6, 0.1, 0, 9.6],
      [0.1, 19.2, -4.8, 0],
      [0.1, 19.2, 4.8, 0],
      [9.6, 0.1, 0, 0],
    ].forEach(([w, d, ox, oz]) => B(w, 0.014, d, 0xffffff, cx + ox, 0.08, cz + oz, S, false));
    const rg = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 1.6, 36),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      })
    );
    rg.rotation.x = -Math.PI / 2;
    rg.position.set(cx, 0.098, cz);
    add(rg, S, false);
    // Mini Quadra: 2 traves completas com rede e área de gol (Norte = Time Verde, Sul = Time Amarelo)
    const netMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const miniGoalsGroup = new THREE.Group();
    miniGoalsGroup.userData.noMerge = true;
    S.add(miniGoalsGroup);

    const addMiniGoal = (gz: number, dirZ: number, accentHex: number) => {
      const halfW = 1.35;
      const gh = 1.82;
      const depth = 0.85;
      const backZ = gz + dirZ * depth;
      // Linha da área do gol
      B(4.6, 0.015, 0.09, 0xffffff, cx, 0.082, gz - dirZ * 2.2, S, false);
      B(0.09, 0.015, 2.2, 0xffffff, cx - 2.25, 0.082, gz - dirZ * 1.1, S, false);
      B(0.09, 0.015, 2.2, 0xffffff, cx + 2.25, 0.082, gz - dirZ * 1.1, S, false);
      // Faixa da cor do time
      B(halfW * 2, 0.016, 0.14, accentHex, cx, 0.084, gz, S, false);
      // Traves frontais + fundo
      B(0.09, gh, 0.09, 0xffffff, cx - halfW, 0, gz);
      B(0.09, gh, 0.09, 0xffffff, cx + halfW, 0, gz);
      B(halfW * 2 + 0.09, 0.09, 0.09, 0xffffff, cx, gh, gz);
      B(0.07, gh, 0.07, accentHex, cx - halfW, 0, backZ);
      B(0.07, gh, 0.07, accentHex, cx + halfW, 0, backZ);
      B(halfW * 2 + 0.07, 0.07, 0.07, accentHex, cx, gh, backZ);
      B(0.07, 0.07, depth, 0xffffff, cx - halfW, gh, gz + dirZ * (depth / 2));
      B(0.07, 0.07, depth, 0xffffff, cx + halfW, gh, gz + dirZ * (depth / 2));
      B(0.07, 0.07, depth, 0xffffff, cx - halfW, 0.04, gz + dirZ * (depth / 2));
      B(0.07, 0.07, depth, 0xffffff, cx + halfW, 0.04, gz + dirZ * (depth / 2));
      // Redes
      const backNet = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 2, gh), netMat);
      backNet.position.set(cx, gh / 2, backZ);
      const topNet = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 2, depth), netMat);
      topNet.rotation.x = Math.PI / 2;
      topNet.position.set(cx, gh, gz + dirZ * (depth / 2));
      const sideNetL = new THREE.Mesh(new THREE.PlaneGeometry(depth, gh), netMat);
      sideNetL.rotation.y = Math.PI / 2;
      sideNetL.position.set(cx - halfW, gh / 2, gz + dirZ * (depth / 2));
      const sideNetR = new THREE.Mesh(new THREE.PlaneGeometry(depth, gh), netMat);
      sideNetR.rotation.y = Math.PI / 2;
      sideNetR.position.set(cx + halfW, gh / 2, gz + dirZ * (depth / 2));
      miniGoalsGroup.add(backNet, topNet, sideNetL, sideNetR);
    };

    addMiniGoal(cz - 9.1, -1, 0x22c55e); // Norte (Time Verde)
    addMiniGoal(cz + 9.1, 1, 0xfacc15); // Sul (Time Amarelo)
  }

  // Portão azul de grades
  {
    const gc = 0x1e5aa8;
    B(0.12, 2.3, 0.12, gc, -38.6, 0, -16);
    B(0.12, 2.3, 0.12, gc, -35.4, 0, -16);
    mkLeaf('azul', -38.5, -16, 1.5, 2.2, gc, 0, 1.45, true);
    mkLeaf('azul', -35.5, -16, 1.5, 2.2, gc, Math.PI, -1.45, true);
  }

  // Área após a grade + quadra coberta
  B(67.5, 0.3, 34, 0x6fa34a, -14.75, -0.3, -33, S, false);
  B(14, 0.05, 2, 0xd9c9a3, -31, 0.008, -18, S, false);
  B(4, 0.05, 3, 0xd9c9a3, -37, 0.008, -17.5, S, false);
  B(2.4, 0.05, 2.2, 0xd9c9a3, -24, 0.008, -19, S, false);
  {
    const cx = -6;
    const cz = -32;
    const YL = 0xf2c230;
    B(42, 0.07, 24, 0x2f6fa8, cx, 0.008, cz, S, false);
    [
      [41, 0.12, 0, -11.4],
      [41, 0.12, 0, 11.4],
      [0.12, 22.8, -20.4, 0],
      [0.12, 22.8, 20.4, 0],
      [0.12, 22.8, 0, 0],
    ].forEach(([w, d, ox, oz]) => B(w, 0.014, d, 0xffffff, cx + ox, 0.08, cz + oz, S, false));
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.8, 2.93, 40),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(cx, 0.098, cz);
    add(ring, S, false);
    B(42.3, 1.5, 0.3, YL, cx, 0, cz - 12);
    // E/W yellow walls trimmed to 23.7 so corners never overlap N/S walls
    B(0.3, 1.5, 23.7, YL, cx - 21, 0, cz);
    B(0.3, 1.5, 23.7, YL, cx + 21, 0, cz);
    B(1.8, 1.5, 0.3, YL, -26.1, 0, cz + 12);
    B(37.8, 1.5, 0.3, YL, -3.9, 0, cz + 12);
    [-26.5, -19.5, -12.5, -5.5, 1.5, 8.5, 14.5].forEach((x) =>
      [cz - 12.2, cz + 12.2].forEach((z) => Y(0.12, 5.2, 0x8a8f94, x, 0, z))
    );
    const MC = 0xb8c0c8;
    const rise = 2.3;
    const half = 13;
    const len = Math.hypot(half, rise);
    const ang = Math.atan(rise / half);
    const r1 = B(43, 0.12, len, MC, cx, 5.2 + rise / 2, cz + half / 2, telhado);
    r1.rotation.x = ang;
    const r2 = B(43, 0.12, len, MC, cx, 5.2 + rise / 2, cz - half / 2, telhado);
    r2.rotation.x = -ang;
    const sh = new THREE.Shape();
    sh.moveTo(-half, 0);
    sh.lineTo(half, 0);
    sh.lineTo(0, rise);
    [cx - 21.2, cx + 21.2].forEach((x) => {
      const g = new THREE.Mesh(
        new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }),
        M(MC)
      );
      g.rotation.y = Math.PI / 2;
      g.position.set(x, 5.2, cz);
      add(g, telhado);
    });

    // Quadra Coberta: 2 Gols completos (Oeste = Time Verde, Leste = Time Amarelo) com rede e área do gol
    const courtNetMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const courtGoalsGroup = new THREE.Group();
    courtGoalsGroup.userData.noMerge = true;
    S.add(courtGoalsGroup);

    const addCourtGoal = (gx: number, dirX: number, accentHex: number) => {
      const halfW = 2.3;
      const gh = 2.25;
      const depth = 1.2;
      const backX = gx + dirX * depth;
      // Área do goleiro / pênalti
      B(0.11, 0.015, 7.6, 0xffffff, gx - dirX * 3.8, 0.082, cz, S, false);
      B(3.8, 0.015, 0.11, 0xffffff, gx - dirX * 1.9, 0.082, cz - 3.75, S, false);
      B(3.8, 0.015, 0.11, 0xffffff, gx - dirX * 1.9, 0.082, cz + 3.75, S, false);
      B(0.24, 0.016, 0.24, 0xffffff, gx - dirX * 5.2, 0.082, cz, S, false);
      // Faixa de cor do time na linha do gol
      B(0.16, 0.016, halfW * 2, accentHex, gx, 0.084, cz, S, false);
      // Traves frontais + fundo
      B(0.11, gh, 0.11, 0xffffff, gx, 0, cz - halfW);
      B(0.11, gh, 0.11, 0xffffff, gx, 0, cz + halfW);
      B(0.11, 0.11, halfW * 2 + 0.12, 0xffffff, gx, gh, cz);
      B(0.08, gh, 0.08, accentHex, backX, 0, cz - halfW);
      B(0.08, gh, 0.08, accentHex, backX, 0, cz + halfW);
      B(0.08, 0.08, halfW * 2 + 0.08, accentHex, backX, gh, cz);
      B(depth, 0.08, 0.08, 0xffffff, gx + dirX * (depth / 2), gh, cz - halfW);
      B(depth, 0.08, 0.08, 0xffffff, gx + dirX * (depth / 2), gh, cz + halfW);
      B(depth, 0.08, 0.08, 0xffffff, gx + dirX * (depth / 2), 0.04, cz - halfW);
      B(depth, 0.08, 0.08, 0xffffff, gx + dirX * (depth / 2), 0.04, cz + halfW);
      // Redes laterais, fundo e teto
      const backNet = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 2, gh), courtNetMat);
      backNet.rotation.y = Math.PI / 2;
      backNet.position.set(backX, gh / 2, cz);
      const topNet = new THREE.Mesh(new THREE.PlaneGeometry(depth, halfW * 2), courtNetMat);
      topNet.rotation.x = Math.PI / 2;
      topNet.position.set(gx + dirX * (depth / 2), gh, cz);
      const sideNetN = new THREE.Mesh(new THREE.PlaneGeometry(depth, gh), courtNetMat);
      sideNetN.position.set(gx + dirX * (depth / 2), gh / 2, cz - halfW);
      const sideNetS = new THREE.Mesh(new THREE.PlaneGeometry(depth, gh), courtNetMat);
      sideNetS.position.set(gx + dirX * (depth / 2), gh / 2, cz + halfW);
      courtGoalsGroup.add(backNet, topNet, sideNetN, sideNetS);
    };

    addCourtGoal(cx - 19.1, -1, 0x22c55e); // Oeste: x = -25.1 (Time Verde)
    addCourtGoal(cx + 19.1, 1, 0xfacc15); // Leste: x = +13.1 (Time Amarelo)
  }

  // Pneus decorativos: topo e laterais
  function decorTire(x: number, z: number, i: number) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.16, 8, 14), M(0x222222));
    t.rotation.x = Math.PI / 2;
    t.position.set(x, 0.16, z);
    add(t, S, false);
    Sp(0.3, [0x66bb6a, 0x43a047, 0xab47bc, 0x9ccc65][i % 4], x, 0.3, z, 0.6, false);
  }
  for (let i = 0; i < 12; i++) decorTire(-3.2 + i * 1.4, -12, i);
  for (let i = 0; i < 7; i++) decorTire(-3.4, -9.8 + i * 1.4, i);
  for (let i = 0; i < 9; i++) decorTire(14.6, -12 + 1.4 * i, i);

  // Caminho de cascalho
  B(15, 0.08, 1.6, 0xd9c7a3, 5.5, 0.006, 1.2, S, false);

  // Canteiros
  function plant(n: string, c: number, x: number, z: number, k: number) {
    const y = 0.36;
    if (n === 'alface') Sp(0.22, c, x, y + 0.1, z, 0.55, false);
    else if (n === 'couve') Sp(0.3, c, x, y + 0.25, z, 0.8, false);
    else if (n === 'cebolinha') {
      for (let j = 0; j < 3; j++) Co(0.05, 0.55, c, x + (j - 1) * 0.1, y, z + (j % 2) * 0.08, false);
    } else if (n === 'tomate') {
      Y(0.03, 1.3, 0x8a6a3a, x, y, z, S, false);
      Sp(0.28, c, x, y + 0.75, z, 1.2, false);
      Sp(0.07, 0xd32f2f, x + 0.15, y + 0.6, z, undefined, false);
      Sp(0.07, 0xd32f2f, x - 0.12, y + 0.95, z + 0.1, undefined, false);
    } else {
      Sp(0.25 + 0.04 * (k % 3), c, x, y + 0.2, z, undefined, false);
    }
  }

  (
    [
      [-0.7, 1.4, 'alface', 0x7cb342],
      [2.7, 1.4, 'couve', 0x2e7d32],
      [6.1, 1.4, 'cebolinha', 0xa5d66a],
      [9.5, 1.4, 'tomate', 0x4caf50],
      [12.3, 0.8, 'ervas', 0x558b2f],
    ] as [number, number, string, number][]
  ).forEach(([x, w, n, c]) => {
    B(w + 0.4, 0.3, 10, 0x8a4a2a, x, 0, -5.6);
    B(w + 0.2, 0.335, 9.82, 0x3b2418, x, 0, -5.6, S, false);
    B(w, 0.024, 9.7, 0xefe3c8, x, 0.34, -5.6, S, false);
    B(0.04, 0.03, 9.65, 0x111111, x - w / 2 + 0.1, 0.366, -5.6, S, false);
    for (let k = 0; k < 9; k++) {
      (w > 1 ? [-0.35, 0.35] : [0]).forEach((dx) => plant(n, c, x + dx, -10.1 + k * 1.1, k));
    }
  });

  // Sombrite cobrindo toda a horta
  const rede = new THREE.Group();
  S.add(rede);
  [-4.6, 4.6, 13.8].forEach((x) =>
    [-13.2, 0.8].forEach((z) => Y(0.07, 2.6, 0x8a6a3a, x, 0, z, rede, false))
  );
  const nt = new THREE.Mesh(
    new THREE.PlaneGeometry(18.4, 14),
    new THREE.MeshBasicMaterial({
      color: 0x111111,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
    })
  );
  nt.rotation.x = -Math.PI / 2;
  nt.position.set(4.6, 2.7, -6.2);
  rede.add(nt);

  // Horta com sombrite nos fundos
  {
    B(5.2, 0.05, 17, 0x4a3a28, -45.7, 0.008, -38.5, S, false);
    (
      [
        [-47, 'alface', 0x7cb342],
        [-44.4, 'couve', 0x2e7d32],
      ] as [number, string, number][]
    ).forEach(([x, n, c]) => {
      B(1.6, 0.3, 13, 0x8a4a2a, x, 0, -38.5);
      B(1.4, 0.335, 12.82, 0x3b2418, x, 0, -38.5, S, false);
      B(1.2, 0.024, 12.7, 0xefe3c8, x, 0.34, -38.5, S, false);
      for (let k = 0; k < 10; k++) {
        [-0.3, 0.3].forEach((dx) => plant(n, c, x + dx, -44.6 + k * 1.3, k));
      }
    });
    const nw = (len: number, x: number, z: number, ry: number) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(len, 2.4),
        new THREE.MeshBasicMaterial({
          color: 0x111111,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
        })
      );
      m.rotation.y = ry;
      m.position.set(x, 1.2, z);
      rede.add(m);
    };
    nw(17, -48.3, -38.5, Math.PI / 2);
    nw(17, -43.1, -38.5, Math.PI / 2);
    nw(5.2, -45.7, -47, 0);
    nw(1.8, -47.4, -30, 0);
    nw(1.8, -44, -30, 0);
    const tp = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 17),
      new THREE.MeshBasicMaterial({
        color: 0x111111,
        transparent: true,
        opacity: 0.4,
        side: THREE.DoubleSide,
      })
    );
    tp.rotation.x = -Math.PI / 2;
    tp.position.set(-45.7, 2.5, -38.5);
    rede.add(tp);
    [-48.3, -43.1].forEach((x) =>
      [-47, -42.6, -38.2, -33.8, -30].forEach((z) => Y(0.07, 2.5, 0x8a6a3a, x, 0, z, rede))
    );
    [-46.5, -44.9].forEach((x) => Y(0.07, 2.5, 0x8a6a3a, x, 0, -30, rede));
  }

  // Torre d'água vermelha
  B(5.6, 0.08, 3.4, 0xbfbfb8, 6, 0, 7);
  col(5.05, 6.95, 6.05, 7.95, 0, 10.5);
  B(1.9, 10, 1.9, 0xd58a72, 6, 0.08, 7);
  B(2.3, 0.5, 2.3, 0xc9785f, 6, 10.08, 7);
  B(1.1, 1.8, 0.05, 0x7a3a2a, 6, 0.08, 7.98);
  B(0.6, 0.8, 0.05, 0x333333, 6, 7.5, 7.98);
  Y(0.04, 1.6, 0x888888, 6, 10.6, 7);
  Y(0.08, 1.1, 0x777777, 7.7, 0.08, 6.2);
  B(0.8, 0.1, 0.1, 0x2a7fd4, 7.35, 0.3, 6.2);
  B(0.35, 0.08, 0.08, 0x2a7fd4, 7.5, 1.0, 6.2);
  B(0.14, 0.14, 6.3, 0x2a7fd4, 6, 0.05, 2.95);
  B(16, 0.14, 0.14, 0x2a7fd4, 5.5, 0.05, -0.1);

  // Estação de Compostagem ao lado da Horta Principal
  const compostPos = { x: 12.8, z: 4.2 };
  {
    const cx = compostPos.x;
    const cz = compostPos.z;
    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz);
    col(cx - 0.85, cx + 0.85, cz - 0.65, cz + 0.65, 0, 1.15);

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 1.25), M(0xbeb8aa));
    base.position.y = 0.04;
    base.receiveShadow = true;
    grp.add(base);

    // Ripas de madeira laterais
    [0.24, 0.48, 0.72].forEach((y) => {
      const f = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 0.08), M(0x7a4a2a));
      f.position.set(0, y, 0.48);
      f.castShadow = true;
      const b = f.clone();
      b.position.z = -0.48;
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 1.0), M(0x7a4a2a));
      l.position.set(-0.72, y, 0);
      l.castShadow = true;
      const r = l.clone();
      r.position.x = 0.72;
      grp.add(f, b, l, r);
    });
    [-0.72, 0.72].forEach((px) =>
      [-0.48, 0.48].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), M(0x5b3a1e));
        post.position.set(px, 0.45, pz);
        post.castShadow = true;
        grp.add(post);
      })
    );

    // Camada de adubo orgânico rico + folhas secas
    const compostSoil = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.56, 0.88), M(0x2d1c10));
    compostSoil.position.y = 0.34;
    const leaves = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.1, 0.78), M(0x8c7032));
    leaves.position.y = 0.64;

    // Tampa inclinada entreaberta
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.06, 1.06), M(0x5b3a1e));
    lid.position.set(0, 0.98, -0.08);
    lid.rotation.x = -0.28;
    lid.castShadow = true;

    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.3, 1.4),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hit.position.y = 0.65;
    hit.userData.compost = true;
    hit.userData.keep = true;

    grp.add(compostSoil, leaves, lid, hit);
    S.add(grp);
  }

  // Árvores pelo terreno
  function tree(x: number, z: number, s: number, i: number) {
    col(x - 0.3 * s, x + 0.3 * s, z - 0.3 * s, z + 0.3 * s, 0, 3.5);
    const c = [0x2f6b2a, 0x3c7d34, 0x285f2a][i % 3];
    Y(0.28 * s, 2.6 * s, 0x6b4a2b, x, 0, z);
    Sp(1.7 * s, c, x, 3.5 * s, z);
    Sp(1.2 * s, c + 0x0a1408, x + 0.9 * s, 3.1 * s, z + 0.4 * s);
  }
  [
    [16.6, -9, 1.1],
    [16.6, -3.8, 1.1],
    [17.4, -13, 1.3],
    [17.4, 3, 1.3],
    [17.4, 9, 1.4],
    [17.4, 15, 1.3],
  ].forEach((a, i) => tree(a[0], a[1], a[2], i));

  // Vegetação instanciada
  let sd = 7;
  const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const D = new THREE.Object3D();
  const ex: [number, number, number, number][] = [
    [-39.5, 16.5, -23.5, 30.5],
    [-17.8, -10.5, -5.2, 11.4],
    [-5.8, -14.4, 14.2, 1.2],
    [3, 5.2, 9, 8.8],
    [13.8, -13.6, 15.4, 1],
    [-44, 55.5, 19.5, 59.5],
    [-48.6, -10.5, -5.5, 11.4],
    [-48.6, 10.4, -43.7, 63],
    [-39.5, 34, -14, 42.5],
    [PROERD_AREA_POS.x - 4.4, PROERD_AREA_POS.z - 4.0, PROERD_AREA_POS.x + 4.4, PROERD_AREA_POS.z + 4.0],
    // Espaço de Reconhecimento (Galeria dos Professores + Ranking Geral + Pódio no muro leste)
    [14.5, 23.5, 19.0, 47.6],
  ];
  function pts(n: number, rg: [number, number, number, number][]) {
    const o: [number, number][] = [];
    let t = 0;
    while (o.length < n && t++ < n * 20) {
      const r = rg[(rn() * rg.length) | 0];
      const x = r[0] + rn() * (r[2] - r[0]);
      const z = r[1] + rn() * (r[3] - r[1]);
      if (!ex.some((e) => x > e[0] && x < e[2] && z > e[1] && z < e[3])) o.push([x, z]);
    }
    return o;
  }
  function veg(p: [number, number][], parts: [THREE.BufferGeometry, number[]][], sc: number) {
    if (p.length === 0) return;
    const ims = parts.map((q) => new THREE.InstancedMesh(q[0], M(0xffffff), p.length));
    p.forEach((q, i) => {
      D.position.set(q[0], 0, q[1]);
      D.rotation.set(0, rn() * 6, 0);
      const k = sc * (0.7 + rn() * 0.8);
      D.scale.set(k, k * (0.8 + rn() * 0.7), k);
      D.updateMatrix();
      ims.forEach((im, j) => {
        im.setMatrixAt(i, D.matrix);
        const c = parts[j][1];
        im.setColorAt(i, new THREE.Color(c[(rn() * c.length) | 0]));
      });
    });
    ims.forEach((im) => {
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
      S.add(im);
    });
  }
  const tuft = new THREE.ConeGeometry(0.05, 0.24, 5).translate(0, 0.12, 0);
  const weed = new THREE.ConeGeometry(0.09, 0.4, 6).translate(0, 0.2, 0);
  const stem = new THREE.CylinderGeometry(0.01, 0.01, 0.24, 4).translate(0, 0.12, 0);
  const head = new THREE.SphereGeometry(0.055, 8, 6).translate(0, 0.28, 0);

  veg(pts(110, [[-18, -15.7, 18.8, 18]]), [[tuft, [0x7cb342, 0x8bc34a, 0x558b2f, 0x9ccc65]]], 1);
  veg(
    pts(40, [
      [-18, -15.8, 18.8, -15],
      [18, -15.8, 18.9, 18],
      [-18, -15.8, -17.3, -10.6],
      [-5.2, -9.6, -4.4, 10.8],
      [15.4, -13.6, 17.5, 1],
      [-5, 12, 18.8, 18],
    ]),
    [[weed, [0x4f7a2a, 0x3e6b22, 0x6b8e23, 0x7a8f3a]]],
    1
  );
  veg(
    pts(60, [
      [-17.5, -15, -6.3, -10.6],
      [-5, 3, 18.8, 18],
      [-5.2, -9, -3, 10.5],
      [15, -14, 18.8, 1.5],
    ]),
    [
      [stem, [0x4caf50]],
      [head, [0xffeb3b, 0xf06292, 0xffffff, 0xff7043, 0xba68c8, 0xe53935]],
    ],
    0.9
  );
  ex.push([-47.2, -10.5, -16.5, 11.4]);
  veg(pts(85, [[-48.3, -15.7, -18.4, 18]]), [[tuft, [0x7cb342, 0x8bc34a, 0x558b2f, 0x9ccc65]]], 1);
  ex.push([-39.5, 34, -14, 42.5]);
  veg(pts(110, [[-48.3, 18.2, 18.8, 37.8]]), [[tuft, [0x7cb342, 0x8bc34a, 0x558b2f, 0x9ccc65]]], 1);

  // Corredor coberto + chão inferior
  B(67.5, 0.3, 24, 0x6fa34a, -14.75, -0.3, 50, S, false);
  FT(4.6, 0.04, 51.6, -46.2, 0.006, 36.2, 0xd3cbb6, 0xb5ab94);
  {
    const cv = document.createElement('canvas');
    cv.width = 64;
    cv.height = 64;
    const g = cv.getContext('2d');
    if (g) {
      g.fillStyle = '#b9b2a0';
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#9a937f';
      for (let i = 0; i < 4; i++) g.fillRect(0, i * 16 + 9, 64, 6);
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAnisotropy;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 51.6 / 0.9);
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.12, 51.6),
      new THREE.MeshLambertMaterial({ map: t })
    );
    m.position.set(-46.2, 2.66, 36.2);
    add(m);
    [-48.46, -43.94].forEach((x) => B(0.08, 0.18, 51.6, 0x6b5a2b, x, 2.44, 36.2, S, false));
    [12, 20, 28, 36, 44, 52, 60].forEach((z) => B(4.7, 0.1, 0.14, 0x6b5a2b, -46.2, 2.48, z, S, false));
  }
  [12, 20, 28, 36, 44, 52, 60].forEach((z) =>
    [-48.2, -44.2].forEach((x) => Y(0.06, 2.6, 0x6b5a2b, x, 0, z))
  );
  ex.push([-48.6, 10.4, -43.7, 62.5]);

  function bikeRack(x0: number, z0: number, w: number, n: number) {
    B(w, 0.1, 1.6, 0xe8d9a8, x0 + w / 2, 0.008, z0, S, false);
    for (let i = 0; i < n; i++) {
      const a = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 6, 10, Math.PI), M(0x8a6d1a));
      a.position.set(x0 + 0.4 + (i * (w - 0.8)) / (n - 1), 0.105, z0);
      add(a, S, false);
    }
  }

  // Estrada de cimento contínua (interna + aproximação externa do portão de entrada)
  B(62.9, 0.05, 3, 0xd5cfc0, -12.45, 0.008, 57.5, S, false);
  B(14.5, 0.3, 18, 0x6fa34a, 26.25, -0.3, 53.0, S, false);
  B(13.0, 0.05, 3.1, 0xd5cfc0, 25.5, 0.008, 57.5, S, false);
  [
    [-11.7, 19.5, 1.9],
    [-2.2, 19.8, 1.5],
    [6.9, 41.5, 2.2],
    [-26.5, 52, 1.6],
    [-33.9, 60.6, 1],
    [-21.7, 61.3, 1.3],
  ].forEach((a, i) => tree(a[0], a[1], a[2], i));

  mkLeaf('esc', -21.3, 10.2, 1.2, 2.2, 0x2f5f9e, 0, -1.5, false);
  mkLeaf('esc', -47.5, 10.2, 1.15, 2.2, 0x2f5f9e, 0, -1.5, false);
  mkLeaf('esc', -45.2, 10.2, 1.15, 2.2, 0x2f5f9e, Math.PI, 1.5, false);

  col(-27.15, 15.15, -44.15, -43.85, 0, 1.5);
  col(-27.15, -26.85, -44, -20, 0, 1.5);
  col(14.85, 15.15, -44, -20, 0, 1.5);
  col(-27, -25.2, -20.15, -19.85, 0, 1.5);
  col(-22.8, 15, -20.15, -19.85, 0, 1.5);
  col(-48.4, -48.2, -47, -30, 0, 2.4);
  col(-43.2, -43, -47, -30, 0, 2.4);
  col(-48.3, -43.1, -47.1, -46.9, 0, 2.4);
  col(-48.3, -46.5, -30.1, -29.9, 0, 2.4);
  col(-44.9, -43.1, -30.1, -29.9, 0, 2.4);

  bikeRack(-38, 44, 23, 20);
  bikeRack(13, 50, 4.8, 6);
  bikeRack(4.4, 50, 8, 10);

  // Telhadinho triangular sobre a porta de entrada
  {
    const cz = 57.5;
    const half = 2.2;
    const rise = 0.9;
    const len = Math.hypot(half, rise);
    const ang = Math.atan(rise / half);
    const RC = 0xb85c42;
    const a = B(3.4, 0.1, len, RC, 17.45, 2.7 + rise / 2, cz + half / 2);
    a.rotation.x = ang;
    const b = B(3.4, 0.1, len, RC, 17.45, 2.7 + rise / 2, cz - half / 2);
    b.rotation.x = -ang;
    const sh = new THREE.Shape();
    sh.moveTo(-half, 0);
    sh.lineTo(half, 0);
    sh.lineTo(0, rise);
    const g = new THREE.Mesh(
      new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false }),
      M(0xf2f2f2)
    );
    g.rotation.y = Math.PI / 2;
    g.position.set(15.75, 2.7, cz);
    add(g);
    [cz - 2, cz + 2].forEach((z) => Y(0.1, 2.7, 0xf2f2f2, 15.95, 0, z));
  }

  Y(0.6, 0.06, 0x555555, 2.7, 0, 48);
  B(1, 0.02, 0.08, 0x999999, 2.7, 0.06, 48);
  B(0.08, 0.02, 1, 0x999999, 2.7, 0.06, 48);
  veg(pts(130, [[-48.3, 38.2, 18.8, 61.8]]), [[tuft, [0x7cb342, 0x8bc34a, 0x558b2f, 0x9ccc65]]], 1);

  // Nuvens leves no céu diurno
  {
    const cloudMat = new THREE.MeshLambertMaterial({ color: 0xfafcff });
    const cloudSpots: [number, number, number, number][] = [
      [-45, 28, -30, 1.3],
      [-10, 31, -45, 1.6],
      [25, 29, -15, 1.2],
      [-55, 30, 25, 1.5],
      [18, 32, 42, 1.4],
      [-20, 27, 65, 1.1],
    ];
    cloudSpots.forEach(([cx, cy, cz, sc]) => {
      const cg = new THREE.Group();
      cg.position.set(cx, cy, cz);
      [
        [0, 0, 0, 2.2, 0.9, 1.4],
        [-1.8, -0.2, 0.2, 1.4, 0.7, 1.1],
        [1.9, -0.15, -0.1, 1.6, 0.75, 1.2],
      ].forEach(([ox, oy, oz, r1, r2, r3]) => {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), cloudMat);
        puff.scale.set(r1 * sc, r2 * sc, r3 * sc);
        puff.position.set(ox * sc, oy * sc, oz * sc);
        puff.castShadow = false;
        puff.receiveShadow = false;
        puff.userData.keep = true;
        cg.add(puff);
      });
      S.add(cg);
    });
  }

  // Placas pequenininhas de identificação nos locais certos (detectados direto na planta)
  const lab = new THREE.Group();
  S.add(lab);

  const signBoardMat = new THREE.MeshLambertMaterial({ color: 0x263829 });
  const signPostMat = new THREE.MeshLambertMaterial({ color: 0x5d4037 });

  function makeSignTexture(title: string, subtitle?: string): THREE.CanvasTexture {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 160;
    const ctx = cv.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#1f3b26';
      ctx.fillRect(0, 0, 512, 160);
      ctx.strokeStyle = '#d7e8c8';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, 492, 140);
      ctx.fillStyle = '#f5faef';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (subtitle) {
        ctx.font = 'bold 42px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(title.slice(0, 24), 256, 56);
        ctx.fillStyle = '#cbe6b5';
        ctx.font = '600 22px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(subtitle.slice(0, 40), 256, 110);
      } else {
        ctx.font = 'bold 48px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(title.slice(0, 22), 256, 80);
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return tex;
  }

  function wallSign(
    title: string,
    x: number,
    y: number,
    z: number,
    ry: number,
    w: number,
    h: number,
    subtitle?: string
  ) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;

    const frame = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), signBoardMat);
    const faceMat = new THREE.MeshBasicMaterial({
      map: makeSignTexture(title, subtitle),
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.05, h - 0.05), faceMat);
    face.position.z = 0.028;

    g.add(frame, face);
    lab.add(g);
  }

  function postSign(
    title: string,
    x: number,
    z: number,
    ry: number,
    w: number,
    h: number,
    postH: number,
    subtitle?: string,
    doubleSided = true
  ) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, postH, 8), signPostMat);
    post.position.y = postH / 2;
    post.castShadow = false;

    const boardY = postH + h / 2 - 0.04;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), signBoardMat);
    frame.position.y = boardY;
    frame.castShadow = true;

    const tex = makeSignTexture(title, subtitle);
    const faceMat = new THREE.MeshBasicMaterial({
      map: tex,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const front = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.05, h - 0.05), faceMat);
    front.position.set(0, boardY, 0.032);
    g.add(post, frame, front);

    if (doubleSided) {
      const back = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.05, h - 0.05), faceMat);
      back.position.set(0, boardY, -0.032);
      back.rotation.y = Math.PI;
      g.add(back);
    }

    lab.add(g);
  }

  // Plaquinhas discretas ao lado das portas das salas e torre (sem placas gigantes ou óbvias)
  wallSign('Sala 1 · 1º B Agro', -19.05, 1.75, -1.41, 0, 1.12, 0.27);
  wallSign('Sala 2 · 1º A Agro', -19.05, 1.75, 2.21, Math.PI, 1.12, 0.27);
  wallSign('Entrada', -20.7, 2.36, 10.46, 0, 0.96, 0.23);
  wallSign('Coordenação de Pátio', -48.04, 2.66, 5.3, Math.PI / 2, 2.35, 0.46, 'Atendimento · Entrada & Pátio');
  wallSign('Coordenação de Pátio', -51.4, 2.18, 10.47, 0, 2.05, 0.42, 'Janela Externa');
  wallSign('Banheiro', -29.8, 1.85, 30.18, 0, 0.86, 0.28);
  wallSign("Caixa d'Água", 6, 2.35, 7.99, 0, 1.15, 0.34, 'Irrigação');

  // Plaquinha única na entrada da Horta listando as plantas
  postSign(
    'Horta',
    5.5,
    0.55,
    0,
    1.62,
    0.52,
    0.72,
    'Alface · Couve · Cebolinha · Tomate · Ervas'
  );

  // Rádio físico 3D puramente decorativo CULTIVANDO FM ao lado da entrada da Horta
  {
    const radioStand = new THREE.Group();
    radioStand.name = 'cultivando_fm_decorative_radio';
    radioStand.position.set(3.2, 0, 1.45);
    radioStand.rotation.y = 0.22;

    const woodLightMat = new THREE.MeshStandardMaterial({
      color: 0x8b5a2b,
      roughness: 0.78,
      metalness: 0.05,
    });
    const walnutMat = new THREE.MeshStandardMaterial({
      color: 0x4f2d18,
      roughness: 0.56,
      metalness: 0.08,
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x1b2220,
      roughness: 0.45,
      metalness: 0.65,
    });
    const grilleMat = new THREE.MeshStandardMaterial({
      color: 0x26312d,
      roughness: 0.72,
      metalness: 0.35,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd9b25f,
      roughness: 0.32,
      metalness: 0.82,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xd8dee4,
      roughness: 0.22,
      metalness: 0.9,
    });

    // Mesa/suporte rústico de madeira (4 pés + prateleira inferior + tampo)
    const legGeo = new THREE.BoxGeometry(0.065, 0.70, 0.065);
    (
      [
        [-0.37, 0.35, -0.19],
        [0.37, 0.35, -0.19],
        [-0.37, 0.35, 0.19],
        [0.37, 0.35, 0.19],
      ] as [number, number, number][]
    ).forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(legGeo, woodLightMat);
      leg.position.set(lx, ly, lz);
      leg.castShadow = true;
      leg.receiveShadow = true;
      radioStand.add(leg);
    });

    const lowerShelf = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.035, 0.40), woodLightMat);
    lowerShelf.position.set(0, 0.24, 0);
    lowerShelf.castShadow = true;
    lowerShelf.receiveShadow = true;
    radioStand.add(lowerShelf);

    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.055, 0.52), woodLightMat);
    tableTop.position.set(0, 0.725, 0);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    radioStand.add(tableTop);

    // Pés emborrachados do aparelho de rádio
    const footGeo = new THREE.CylinderGeometry(0.03, 0.032, 0.024, 12);
    (
      [
        [-0.29, 0.764, -0.11],
        [0.29, 0.764, -0.11],
        [-0.29, 0.764, 0.11],
        [0.29, 0.764, 0.11],
      ] as [number, number, number][]
    ).forEach(([fx, fy, fz]) => {
      const foot = new THREE.Mesh(footGeo, darkMetalMat);
      foot.position.set(fx, fy, fz);
      radioStand.add(foot);
    });

    // Gabinete principal em nogueira (vintage-moderno)
    const radioY = 0.965;
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.38, 0.30), walnutMat);
    cabinet.position.set(0, radioY, 0);
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;
    radioStand.add(cabinet);

    // Moldura frontal metálica com acabamento dourado sutil
    const frontRim = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.34, 0.018), brassMat);
    frontRim.position.set(0, radioY, 0.146);
    radioStand.add(frontRim);

    const frontFace = new THREE.Mesh(new THREE.BoxGeometry(0.675, 0.315, 0.014), darkMetalMat);
    frontFace.position.set(0, radioY, 0.153);
    radioStand.add(frontFace);

    // Duas grades de alto-falante (esquerda e direita)
    [-0.205, 0.205].forEach((sx) => {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.098, 0.014, 24), brassMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(sx, radioY - 0.035, 0.158);
      radioStand.add(ring);

      const speaker = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.016, 24), grilleMat);
      speaker.rotation.x = Math.PI / 2;
      speaker.position.set(sx, radioY - 0.035, 0.16);
      radioStand.add(speaker);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.012, 16), darkMetalMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(sx, radioY - 0.035, 0.165);
      radioStand.add(cap);

      for (let slat = -2; slat <= 2; slat++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.008, 0.006), brassMat);
        bar.position.set(sx, radioY - 0.035 + slat * 0.026, 0.168);
        radioStand.add(bar);
      }
    });

    // Mostrador luminoso FM (canvas nítido)
    const dialCv = document.createElement('canvas');
    dialCv.width = 512;
    dialCv.height = 128;
    const dctx = dialCv.getContext('2d');
    if (dctx) {
      const grad = dctx.createLinearGradient(0, 0, 512, 128);
      grad.addColorStop(0, '#18241d');
      grad.addColorStop(1, '#0d1712');
      dctx.fillStyle = grad;
      dctx.fillRect(0, 0, 512, 128);

      dctx.strokeStyle = '#d9b25f';
      dctx.lineWidth = 4;
      dctx.strokeRect(4, 4, 504, 120);

      // Faixa de sintonia iluminada em âmbar
      dctx.fillStyle = '#fef3c7';
      dctx.font = 'bold 26px system-ui, sans-serif';
      dctx.textAlign = 'center';
      dctx.fillText('CULTIVANDO FM · 101.7', 256, 44);

      dctx.strokeStyle = 'rgba(253, 230, 138, 0.72)';
      dctx.lineWidth = 2;
      dctx.beginPath();
      dctx.moveTo(42, 74);
      dctx.lineTo(470, 74);
      dctx.stroke();

      for (let i = 0; i <= 20; i++) {
        const tx = 42 + i * ((470 - 42) / 20);
        const tall = i % 5 === 0 ? 16 : 9;
        dctx.beginPath();
        dctx.moveTo(tx, 74 - tall / 2);
        dctx.lineTo(tx, 74 + tall / 2);
        dctx.stroke();
      }

      // Ponteiro vermelho/esmeralda na estação
      dctx.fillStyle = '#4ade80';
      dctx.fillRect(284, 54, 6, 40);

      dctx.fillStyle = '#fde68a';
      dctx.font = '600 18px monospace';
      dctx.textAlign = 'left';
      dctx.fillText('88', 38, 108);
      dctx.textAlign = 'center';
      dctx.fillText('94', 148, 108);
      dctx.fillText('100', 256, 108);
      dctx.fillText('104', 364, 108);
      dctx.textAlign = 'right';
      dctx.fillText('108 MHz', 474, 108);
    }
    const dialTex = new THREE.CanvasTexture(dialCv);
    dialTex.colorSpace = THREE.SRGBColorSpace;
    const dialMat = new THREE.MeshStandardMaterial({
      map: dialTex,
      emissive: new THREE.Color(0x3a2f16),
      emissiveMap: dialTex,
      emissiveIntensity: 0.85,
      roughness: 0.25,
      metalness: 0.1,
    });
    const dialMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.088), dialMat);
    dialMesh.position.set(0, radioY + 0.095, 0.162);
    radioStand.add(dialMesh);

    // LED verde discreto de energia
    const ledMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.011, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0x4ade80 })
    );
    ledMesh.position.set(0.265, radioY + 0.095, 0.163);
    radioStand.add(ledMesh);

    // Dois botões giratórios centrais (Sintonia e Volume)
    [-0.048, 0.048].forEach((kx) => {
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.031, 0.032, 18), brassMat);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(kx, radioY - 0.065, 0.172);
      radioStand.add(knob);
    });

    // Alça superior estilo retrô
    [-0.22, 0.22].forEach((hx) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.07, 0.035), chromeMat);
      post.position.set(hx, radioY + 0.22, 0);
      radioStand.add(post);
    });
    const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.024, 0.035), darkMetalMat);
    handleBar.position.set(0, radioY + 0.255, 0);
    radioStand.add(handleBar);

    // Antena telescópica inclinada
    const antBase = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.03, 12), chromeMat);
    antBase.position.set(0.28, radioY + 0.20, -0.09);
    radioStand.add(antBase);

    const antGroup = new THREE.Group();
    antGroup.position.set(0.28, radioY + 0.21, -0.09);
    antGroup.rotation.z = -0.26;
    antGroup.rotation.x = -0.08;
    const antRod = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.009, 0.62, 10), chromeMat);
    antRod.position.y = 0.31;
    antGroup.add(antRod);
    const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 10), chromeMat);
    antTip.position.y = 0.625;
    antGroup.add(antTip);
    radioStand.add(antGroup);

    // Plaquinha decorativa frontal na mesa ("CULTIVANDO FM · Rádio da Horta")
    const plaqueCv = document.createElement('canvas');
    plaqueCv.width = 512;
    plaqueCv.height = 128;
    const pctx = plaqueCv.getContext('2d');
    if (pctx) {
      pctx.fillStyle = '#0f2419';
      pctx.fillRect(0, 0, 512, 128);
      pctx.strokeStyle = '#d9b25f';
      pctx.lineWidth = 6;
      pctx.strokeRect(6, 6, 500, 116);
      pctx.fillStyle = '#f5efe2';
      pctx.font = 'bold 40px system-ui, sans-serif';
      pctx.textAlign = 'center';
      pctx.fillText('CULTIVANDO FM', 256, 64);
      pctx.fillStyle = '#86efac';
      pctx.font = '600 22px system-ui, sans-serif';
      pctx.fillText('Rádio Oficial da Horta', 256, 102);
    }
    const plaqueTex = new THREE.CanvasTexture(plaqueCv);
    plaqueTex.colorSpace = THREE.SRGBColorSpace;
    const plaqueBack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.02), brassMat);
    plaqueBack.position.set(0, 0.56, 0.235);
    radioStand.add(plaqueBack);
    const plaqueFront = new THREE.Mesh(
      new THREE.PlaneGeometry(0.59, 0.138),
      new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.45, metalness: 0.1 })
    );
    plaqueFront.position.set(0, 0.56, 0.247);
    radioStand.add(plaqueFront);

    S.add(radioStand);
    // Colisão compacta apenas para o suporte (objeto puramente decorativo)
    COL.push({ x0: 2.68, x1: 3.72, z0: 1.12, z1: 1.78, y0: 0, y1: 1.3 });
  }

  // Plaquinha discreta da Composteira e dos espaços educativos
  postSign('Composteira', 12.8, 5.0, 0, 1.05, 0.34, 0.68, 'Adubo orgânico');
  postSign('Horta de Pneus', -19.2, -12.3, Math.PI, 1.25, 0.38, 0.68, 'Toque para adotar');
  postSign('Horta Sombrite', -43.5, -29.7, 0, 1.25, 0.38, 0.72, 'Cultivo protegido');
  postSign('Bicicletário', -26.5, 45.2, 0, 1.0, 0.32, 0.66);

  // Placas limpas de limite do mapa ("Ainda em construção") + cercado baixo discreto nas bordas abertas
  {
    const makeConstructionSignTexture = () => {
      const cv = document.createElement('canvas');
      cv.width = 512;
      cv.height = 192;
      const ctx = cv.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#f8f5ec';
        ctx.fillRect(0, 0, 512, 192);

        // Faixa sutil âmbar/escura de obra no topo e na base
        ctx.fillStyle = '#d97706';
        ctx.fillRect(0, 0, 512, 22);
        ctx.fillRect(0, 170, 512, 22);
        ctx.fillStyle = '#1f2937';
        for (let sx = -40; sx < 560; sx += 44) {
          ctx.beginPath();
          ctx.moveTo(sx, 0);
          ctx.lineTo(sx + 20, 0);
          ctx.lineTo(sx + 4, 22);
          ctx.lineTo(sx - 16, 22);
          ctx.closePath();
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(sx, 170);
          ctx.lineTo(sx + 20, 170);
          ctx.lineTo(sx + 4, 192);
          ctx.lineTo(sx - 16, 192);
          ctx.closePath();
          ctx.fill();
        }

        // Borda interna limpa
        ctx.strokeStyle = '#1f2937';
        ctx.lineWidth = 4;
        ctx.strokeRect(10, 30, 492, 132);

        // Texto único e objetivo
        ctx.fillStyle = '#14261c';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 34px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText('AINDA EM CONSTRUÇÃO', 256, 98);
      }
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAnisotropy;
      return tex;
    };

    const constructionTex = makeConstructionSignTexture();
    const constructionFaceMat = new THREE.MeshBasicMaterial({
      map: constructionTex,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const postWoodMat = M(0x5b422a);
    const frameDarkMat = M(0x1f2937);

    const addConstructionSign = (x: number, z: number, ry: number, doubleSided = true) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = ry;

      [-0.9, 0.9].forEach((px) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.72, 0.1), postWoodMat);
        post.position.set(px, 0.86, 0);
        post.castShadow = false;
        g.add(post);
      });

      const board = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.92, 0.08), frameDarkMat);
      board.position.y = 1.38;
      board.castShadow = true;

      const front = new THREE.Mesh(new THREE.PlaneGeometry(2.26, 0.84), constructionFaceMat);
      front.position.set(0, 1.38, 0.048);
      front.userData.keep = true;
      g.add(board, front);

      if (doubleSided) {
        const back = new THREE.Mesh(new THREE.PlaneGeometry(2.26, 0.84), constructionFaceMat);
        back.position.set(0, 1.38, -0.048);
        back.rotation.y = Math.PI;
        back.userData.keep = true;
        g.add(back);
      }

      S.add(g);
    };

    // Cercado baixo de madeira demarcando o fim do mapa com visual organizado e natural
    const addEdgeFence = (x0: number, z0: number, x1: number, z1: number) => {
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      if (len < 0.5) return;
      const midX = (x0 + x1) / 2;
      const midZ = (z0 + z1) / 2;
      const horiz = Math.abs(dx) >= Math.abs(dz);
      const railTop = B(horiz ? len : 0.07, 0.07, horiz ? 0.07 : len, 0x6b4e33, midX, 0.78, midZ, S, false);
      const railMid = B(horiz ? len : 0.06, 0.06, horiz ? 0.06 : len, 0x6b4e33, midX, 0.42, midZ, S, false);
      railTop.castShadow = false;
      railMid.castShadow = false;
      const step = 4.0;
      const count = Math.max(2, Math.round(len / step) + 1);
      for (let i = 0; i < count; i++) {
        const u = i / (count - 1);
        const px = x0 + dx * u;
        const pz = z0 + dz * u;
        const p = B(0.11, 0.92, 0.11, 0x563e27, px, 0, pz, S, false);
        p.castShadow = false;
      }
    };

    // Limites externos bem definidos
    addEdgeFence(-48.6, 62.0, 18.9, 62.0); // Borda sul
    addEdgeFence(-48.6, 17.6, -48.6, 62.0); // Borda oeste sul
    addEdgeFence(-64.5, -16.0, -64.5, 17.6); // Borda oeste fundos das salas
    addEdgeFence(-64.5, 17.6, -48.6, 17.6); // Conexão oeste
    addEdgeFence(-48.6, -50.0, -48.6, -16.0); // Borda oeste norte
    addEdgeFence(-48.6, -50.0, 19.1, -50.0); // Borda norte
    addEdgeFence(19.1, -50.0, 19.1, -16.0); // Borda leste norte

    // Placas "AINDA EM CONSTRUÇÃO" nos limites (placa leste afastada em x = 31.2 para nunca aparecer na entrada do portão)
    addConstructionSign(31.2, 57.5, -Math.PI / 2, false);
    addConstructionSign(-12, 61.9, Math.PI, true);
    addConstructionSign(-34, 61.9, Math.PI, true);
    addConstructionSign(-48.5, 34, Math.PI / 2, true);
    addConstructionSign(-64.3, 0.4, Math.PI / 2, true);
    addConstructionSign(-48.5, -26, Math.PI / 2, true);
    addConstructionSign(-29, -49.9, 0, true);
    addConstructionSign(4, -49.9, 0, true);
    addConstructionSign(19.0, -28, -Math.PI / 2, true);
  }

  // Sino interativo da Escola ao lado da entrada principal (no pilar de tijolo entre as janelas)
  const bellPos = { x: -24.1, z: 10.75 };
  const bellPivot = new THREE.Group();
  {
    const bellGroup = new THREE.Group();
    bellGroup.position.set(bellPos.x, 0, bellPos.z);
    bellGroup.userData.noMerge = true;

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.35, 10), M(0x5b3a1e));
    post.position.y = 1.175;
    post.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.08), M(0x5b3a1e));
    arm.position.set(0.22, 2.3, 0);
    arm.castShadow = true;

    bellPivot.position.set(0.42, 2.26, 0);
    const bellMat = MS(0xd4a017, 0.25, 0.72);
    const bellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.2, 0.28, 14), bellMat);
    bellBody.position.y = -0.18;
    bellBody.castShadow = true;
    const bellCap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), bellMat);
    bellCap.position.y = -0.04;
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), M(0x333333));
    clapper.position.y = -0.34;
    bellPivot.add(bellBody, bellCap, clapper);

    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 2.4, 8),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hit.position.set(0.25, 1.2, 0);
    hit.userData.schoolBell = true;
    hit.userData.keep = true;

    bellGroup.add(post, arm, bellPivot, hit);
    S.add(bellGroup);
    col(bellPos.x - 0.16, bellPos.x + 0.16, bellPos.z - 0.16, bellPos.z + 0.16, 0, 2.35);
    wallSign('Sino Escolar', bellPos.x, 1.38, bellPos.z + 0.08, 0, 0.68, 0.22);
  }

  // Marca grupos dinâmicos que não devem ser fundidos na malha estática
  telhado.userData.noMerge = true;
  rede.userData.noMerge = true;
  lab.userData.noMerge = true;

  // Otimização Chromebook: junta peças estáticas (inclusive subgrupos não-dinâmicos) em uma só malha por cor
  const NON_PAINTABLE_COLORS = new Set<number>([
    0x6fa34a, 0x629640, 0x2f6b2a, 0x3c7d34, 0x285f2a,
    0x7cb342, 0x2e7d32, 0xa5d66a, 0x4caf50, 0x558b2f,
    0x222222, 0x66bb6a, 0x43a047, 0xab47bc, 0x9ccc65,
    0xd32f2f, 0x8a6a3a, 0x3b2418, 0xefe3c8, 0x111111,
  ]);
  const NO_CAST_SHADOW_COLORS = new Set<number>([
    0x6fa34a, 0xd5cfc0, 0xd6d2c8, 0xd9c9a3, 0xd9c7a3, 0xcfc7b0,
    0xefe3c8, 0x4a3a28, 0xb5553a, 0x2f6fa8, 0xffffff, 0x3b2418,
    0x7cb342, 0xa5d66a, 0x558b2f, 0xd32f2f, 0x66bb6a, 0x43a047,
    0xab47bc, 0x9ccc65, 0xe8d9a8, 0xdcd0b8, 0xc3c9ca,
  ]);
  const paintables: THREE.Mesh[] = [];

  function mergeStatic(parent: THREE.Object3D, collectPaintables = false) {
    const groups = new Map<number, THREE.BufferGeometry[]>();
    const rm: THREE.Mesh[] = [];
    parent.updateMatrixWorld(true);

    const collectFrom = (obj: THREE.Object3D) => {
      if (obj !== parent && obj.userData.noMerge) return;
      const m = obj as THREE.Mesh;
      if (m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh) {
        const mt = m.material as THREE.MeshLambertMaterial;
        if (
          mt &&
          !Array.isArray(mt) &&
          mt.isMeshLambertMaterial &&
          !mt.transparent &&
          !mt.map &&
          !m.userData.keep
        ) {
          const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
          g.applyMatrix4(m.matrixWorld);
          const k = mt.color.getHex();
          if (!groups.has(k)) groups.set(k, []);
          groups.get(k)!.push(g);
          rm.push(m);
        }
        return;
      }
      for (const child of obj.children) {
        collectFrom(child);
      }
    };

    for (const child of parent.children) {
      collectFrom(child);
    }

    rm.forEach((m) => {
      m.parent?.remove(m);
      m.geometry.dispose();
    });
    groups.forEach((gs, k) => {
      let count = 0;
      gs.forEach((g) => (count += g.attributes.position.count));
      const pos = new Float32Array(count * 3);
      const nor = new Float32Array(count * 3);
      let offset = 0;
      gs.forEach((g) => {
        pos.set(g.attributes.position.array as Float32Array, offset * 3);
        nor.set(g.attributes.normal.array as Float32Array, offset * 3);
        offset += g.attributes.position.count;
        g.dispose();
      });
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      bg.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      const merged = new THREE.Mesh(bg, M(k));
      merged.castShadow = !NO_CAST_SHADOW_COLORS.has(k);
      merged.receiveShadow = true;
      parent.add(merged);
      if (collectPaintables && !NON_PAINTABLE_COLORS.has(k)) {
        paintables.push(merged);
      }
    });
  }
  mergeStatic(S, true);
  mergeStatic(telhado, false);
  mergeStatic(rede, false);

  // Latas de tinta em spray escondidas dentro das salas da escola
  const sprayCans: SprayCanData[] = [];
  {
    const nozzleMat = MS(0xf1f5f9, 0.35, 0.2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.75 });
    const canSpots: { x: number; y: number; z: number; hex: string; colorNum: number; roomName: string }[] = [
      { x: -17.04, y: 0.78, z: -5.0, hex: '#ef4444', colorNum: 0xef4444, roomName: 'Sala 1' },
      { x: -17.04, y: 0.78, z: 6.8, hex: '#3b82f6', colorNum: 0x3b82f6, roomName: 'Sala 2' },
      { x: -26.75, y: 0.68, z: 38.2, hex: '#facc15', colorNum: 0xfacc15, roomName: 'Construção' },
      { x: -26.8, y: 0.68, z: 26.8, hex: '#22c55e', colorNum: 0x22c55e, roomName: 'Construção (Banheiro)' },
    ];

    // Pequenas mesas para apoiar 1 lata de spray em cada construção
    [
      [-26.75, 38.2],
      [-26.8, 26.8],
    ].forEach(([tx, tz]) => {
      const tableTop = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.9), M(0x8a5a2b));
      tableTop.position.set(tx, 0.65, tz);
      tableTop.castShadow = true;
      tableTop.receiveShadow = true;
      const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.64, 8), M(0x555555));
      tableLeg.position.set(tx, 0.32, tz);
      tableLeg.castShadow = true;
      S.add(tableTop, tableLeg);
    });

    canSpots.forEach((spot, idx) => {
      const g = new THREE.Group();
      g.position.set(spot.x, spot.y, spot.z);
      g.userData.noMerge = true;

      const canMat = MS(spot.colorNum, 0.3, 0.45);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 12), canMat);
      body.position.y = 0.17;
      body.castShadow = false;

      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), nozzleMat);
      dome.position.y = 0.34;

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.07, 8), nozzleMat);
      cap.position.y = 0.44;

      const halo = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 18), ringMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.015;

      const hit = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, 0.9, 8),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hit.position.y = 0.4;
      hit.userData.sprayCan = idx;

      g.add(body, dome, cap, halo, hit);
      S.add(g);
      sprayCans.push({
        id: idx,
        g,
        x: spot.x,
        y: spot.y,
        z: spot.z,
        color: spot.hex,
        roomName: spot.roomName,
      });
    });
  }

  // Pneus grandes interativos perto das janelas
  const tires: TireData[] = [];
  const tgm = new THREE.TorusGeometry(0.55, 0.22, 8, 16);
  const tmat = M(0x1c1c1c);
  [-28.8, -25.6, -22.4, -19.2, -16, -12.8, -9.6].forEach((x, i) => {
    const P = PLANTS[i];
    const grp = new THREE.Group();
    grp.position.set(x, 0, -11);
    grp.userData.noMerge = true;
    S.add(grp);
    [0.22, 0.66].forEach((y) => {
      const m = new THREE.Mesh(tgm, tmat);
      m.rotation.x = Math.PI / 2;
      m.position.y = y;
      m.castShadow = true;
      grp.add(m);
    });
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 14), M(0x5a3d22));
    soil.position.y = 0.8;
    grp.add(soil);
    const pl = new THREE.Group();
    pl.position.y = 0.82;
    grp.add(pl);
    [
      [0, 0, 0],
      [0.22, 0.1, 0.12],
      [-0.2, 0.08, -0.14],
    ].forEach(([a, b, c]) => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.5, 5), M(0x3e7d32));
      st.position.set(a, 0.25, c);
      pl.add(st);
      const lf = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), M(P.cor));
      lf.scale.set(1, 0.55, 1);
      lf.position.set(a, 0.55 + b, c);
      pl.add(lf);
    });
    const fr = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), M(P.fruto || 0xf5e663));
    fr.position.set(0.12, 0.78, 0.05);
    pl.add(fr);
    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.85, 1.6, 10),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hit.position.y = 0.8;
    hit.userData.tire = i;
    grp.add(hit);
    col(x - 0.7, x + 0.7, -11.7, -10.3, 0, 0.9);
    tires.push({ i, grp, pl, fr, P, tag: null, nome: null });
  });

  // Trepadeira com espinhos nas grades dos fundos (otimizada mantendo visual cheio)
  {
    let sdV = 11;
    const r = () => (sdV = (sdV * 16807) % 2147483647) / 2147483647;
    const NL = 1900;
    const NT = 400;
    const NS = 1000;
    const L = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(0.115, 0),
      new THREE.MeshLambertMaterial({ color: 0xffffff }),
      NL
    );
    const T = new THREE.InstancedMesh(new THREE.ConeGeometry(0.022, 0.14, 4), M(0x6b4a2b), NT);
    const St = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.04, 0.04), M(0x2a5a1f), NS);
    const o = new THREE.Object3D();
    const cc = new THREE.Color();
    let nl = 0;
    let nt = 0;
    let ns = 0;
    const gate = (x: number) => x > -38.9 && x < -35.1;
    for (let s = 0; s < 4; s++) {
      const base = 0.45 + s * 0.5;
      const amp = 0.16 + r() * 0.12;
      const f = 0.8 + r() * 0.6;
      const ph = r() * 6;
      for (let x = -48.4; x < 18.9; x += 0.45) {
        if (gate(x)) continue;
        for (const side of [-1, 1]) {
          const y = base + amp * Math.sin(f * x + ph + side);
          const sl = amp * f * Math.cos(f * x + ph + side);
          if (ns < NS) {
            o.position.set(x, y, -16 + side * 0.1);
            o.rotation.set(0, 0, Math.atan(sl));
            o.scale.set(1, 1, 1);
            o.updateMatrix();
            St.setMatrixAt(ns++, o.matrix);
          }
          for (let k = 0; k < 2; k++) {
            if (nl < NL && r() < 0.85) {
              o.position.set(
                x + (r() - 0.5) * 0.3,
                y + (r() - 0.5) * 0.3,
                -16 + side * (0.1 + r() * 0.07)
              );
              o.rotation.set(r() * 3, r() * 3, r() * 3);
              const q = 0.9 + r() * 0.9;
              o.scale.set(q, q * 0.55, q);
              o.updateMatrix();
              L.setMatrixAt(nl, o.matrix);
              cc.setHSL(0.26 + r() * 0.07, 0.55, 0.22 + r() * 0.14);
              L.setColorAt(nl++, cc);
            }
          }
          if (nt < NT && r() < 0.35) {
            o.position.set(x, y, -16 + side * 0.13);
            o.rotation.set(side * (Math.PI / 2) + (r() - 0.5) * 0.8, 0, (r() - 0.5) * 1.2);
            o.scale.set(1, 1, 1);
            o.updateMatrix();
            T.setMatrixAt(nt++, o.matrix);
          }
        }
      }
    }
    L.count = nl;
    T.count = nt;
    St.count = ns;
    [L, T, St].forEach((m) => {
      m.castShadow = false;
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
      S.add(m);
    });
    if (L.instanceColor) L.instanceColor.needsUpdate = true;
  }

  // Chuva
  const rainCount = 1200;
  const rainPositions = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPositions[i * 3] = -50 + Math.random() * 72;
    rainPositions[i * 3 + 1] = Math.random() * 30;
    rainPositions[i * 3 + 2] = -50 + Math.random() * 114;
  }
  const rain = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(rainPositions, 3)),
    new THREE.PointsMaterial({ color: 0x9ec9ff, size: 0.22, transparent: true, opacity: 0.7 })
  );
  rain.visible = false;
  rain.frustumCulled = false;
  S.add(rain);

  // Bolas nas duas quadras
  const balls: BallData[] = [];
  function mkBall(x: number, z: number, b: [number, number, number, number]) {
    const g = new THREE.Group();
    g.userData.noMerge = true;
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), MS(0xffffff, 0.35, 0.05));
    w.castShadow = true;
    g.add(w);
    [
      [0.15, 0.12, 0.1],
      [-0.12, 0.14, -0.12],
      [0.02, -0.2, 0.1],
    ].forEach((q) => {
      const k = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), M(0x222222));
      k.position.set(q[0], q[1], q[2]);
      g.add(k);
    });
    g.position.set(x, 0.22, z);
    S.add(g);
    balls.push({ g, x, y: 0.22, z, vx: 0, vy: 0, vz: 0, b });
  }
  mkBall(-6, -32, [-26.05, 14.05, -43.25, -20.75]);
  mkBall(-36.5, -33, [-41.15, -31.85, -42.85, -23.15]);

  // Pódio 3D (3º, 2º e 1º lugar) no muro interno leste ao lado do bicicletário
  const podiumCv = document.createElement('canvas');
  podiumCv.width = 960;
  podiumCv.height = 420;
  const podiumCtx = podiumCv.getContext('2d');
  const podiumTex = new THREE.CanvasTexture(podiumCv);
  podiumTex.colorSpace = THREE.SRGBColorSpace;
  podiumTex.anisotropy = maxAnisotropy;

  interface PodiumStatueRef {
    group: THREE.Group;
    shirtMat: THREE.MeshStandardMaterial;
  }
  const podiumStatues: PodiumStatueRef[] = [];

  {
    const podiumGroup = new THREE.Group();
    podiumGroup.userData.noMerge = true;
    podiumGroup.position.set(18.25, 0, 44.5);
    podiumGroup.rotation.y = -Math.PI / 2;
    S.add(podiumGroup);
    col(17.55, 18.85, 42.1, 46.9, 0, 2.5);

    // Base do tablado
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.14, 1.3),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 })
    );
    deck.position.set(0, 0.07, 0);
    deck.receiveShadow = true;
    podiumGroup.add(deck);

    // Quadro-mural no muro acima dos degraus
    const frameMesh = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 1.85, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
    );
    frameMesh.position.set(0, 2.38, -0.52);
    frameMesh.castShadow = true;
    podiumGroup.add(frameMesh);

    const trimMesh = new THREE.Mesh(
      new THREE.BoxGeometry(4.5, 0.07, 0.11),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.4 })
    );
    trimMesh.position.set(0, 3.31, -0.52);
    podiumGroup.add(trimMesh);

    const boardFace = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 1.66),
      new THREE.MeshBasicMaterial({
        map: podiumTex,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    boardFace.position.set(0, 2.38, -0.47);
    podiumGroup.add(boardFace);

    // 3 Degraus: [rankIdx 0=1º,1=2º,2=3º], x, height, colorHex, label
    const stepSpecs: { rank: 0 | 1 | 2; lx: number; h: number; color: number; label: string }[] = [
      { rank: 1, lx: -1.35, h: 0.66, color: 0xcbd5e1, label: '2' },
      { rank: 0, lx: 0.0, h: 0.98, color: 0xf59e0b, label: '1' },
      { rank: 2, lx: 1.35, h: 0.44, color: 0xb45309, label: '3' },
    ];

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c9a5, roughness: 0.55 });
    const trouserMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

    // Store statue refs indexed by rank (0 = 1st, 1 = 2nd, 2 = 3rd)
    const rankedStatues: (PodiumStatueRef | null)[] = [null, null, null];

    stepSpecs.forEach((sp) => {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, sp.h, 0.86),
        new THREE.MeshStandardMaterial({
          color: sp.color,
          roughness: 0.38,
          metalness: 0.28,
        })
      );
      step.position.set(sp.lx, 0.14 + sp.h / 2, 0.05);
      step.castShadow = true;
      step.receiveShadow = true;
      podiumGroup.add(step);

      // Placa frontal do número (1, 2, 3)
      const nCv = document.createElement('canvas');
      nCv.width = 128;
      nCv.height = 128;
      const nCtx = nCv.getContext('2d');
      if (nCtx) {
        nCtx.fillStyle = sp.rank === 0 ? '#92400e' : sp.rank === 1 ? '#334155' : '#451a03';
        nCtx.fillRect(0, 0, 128, 128);
        nCtx.fillStyle = '#ffffff';
        nCtx.font = 'bold 74px "Plus Jakarta Sans", Arial, sans-serif';
        nCtx.textAlign = 'center';
        nCtx.textBaseline = 'middle';
        nCtx.fillText(`${sp.label}º`, 64, 66);
      }
      const nTex = new THREE.CanvasTexture(nCv);
      nTex.colorSpace = THREE.SRGBColorSpace;
      const numPlate = new THREE.Mesh(
        new THREE.PlaneGeometry(0.42, 0.36),
        new THREE.MeshBasicMaterial({
          map: nTex,
          polygonOffset: true,
          polygonOffsetFactor: -2,
        })
      );
      numPlate.position.set(sp.lx, 0.14 + sp.h * 0.55, 0.49);
      podiumGroup.add(numPlate);

      // Miniatura do campeão sobre o degrau
      const fig = new THREE.Group();
      fig.position.set(sp.lx, 0.14 + sp.h, 0.06);
      fig.visible = false;
      const shirtMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.65 });
      const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.3, 10), trouserMat);
      legs.position.y = 0.15;
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.32, 10), shirtMat);
      torso.position.y = 0.44;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), skinMat);
      head.position.y = 0.72;
      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.1, 0.08, 8),
        new THREE.MeshStandardMaterial({ color: sp.color, roughness: 0.3, metalness: 0.45 })
      );
      crown.position.y = 0.85;
      fig.add(legs, torso, head, crown);
      podiumGroup.add(fig);
      rankedStatues[sp.rank] = { group: fig, shirtMat };
    });

    rankedStatues.forEach((s) => {
      if (s) podiumStatues.push(s);
    });
  }

  const updatePodium = (top3: PodiumEntryVisual[]) => {
    for (let i = 0; i < 3; i++) {
      const st = podiumStatues[i];
      const entry = top3[i];
      if (st) {
        if (entry) {
          st.group.visible = true;
          st.shirtMat.color.set(entry.color || '#3b82f6');
        } else {
          st.group.visible = false;
        }
      }
    }

    if (!podiumCtx) return;
    const pGrad = podiumCtx.createLinearGradient(0, 0, 0, 420);
    pGrad.addColorStop(0, '#0a1912');
    pGrad.addColorStop(1, '#10241b');
    podiumCtx.fillStyle = pGrad;
    podiumCtx.fillRect(0, 0, 960, 420);

    // Moldura dupla dourada refinada
    podiumCtx.strokeStyle = '#e9c46a';
    podiumCtx.lineWidth = 7;
    podiumCtx.strokeRect(12, 12, 936, 396);
    podiumCtx.strokeStyle = 'rgba(233, 196, 106, 0.32)';
    podiumCtx.lineWidth = 2;
    podiumCtx.strokeRect(24, 24, 912, 372);

    podiumCtx.fillStyle = '#f5efe2';
    podiumCtx.textAlign = 'center';
    podiumCtx.textBaseline = 'middle';
    podiumCtx.font = '800 40px "Plus Jakarta Sans", Arial, sans-serif';
    podiumCtx.fillText('PÓDIO DOS CAMPEÕES · TOP 3', 480, 58);

    podiumCtx.fillStyle = '#b7d4c2';
    podiumCtx.font = '600 20px "Plus Jakarta Sans", Arial, sans-serif';
    podiumCtx.fillText('Classificação geral a partir do 4º lugar no painel ao lado', 480, 98);

    const colCoords = [
      { idx: 1, cx: 185, label: '2º LUGAR', accent: '#cbd5e1', bg: 'rgba(148, 163, 184, 0.14)' },
      { idx: 0, cx: 480, label: '1º LUGAR', accent: '#f5c542', bg: 'rgba(245, 197, 66, 0.18)' },
      { idx: 2, cx: 775, label: '3º LUGAR', accent: '#d4843e', bg: 'rgba(212, 132, 62, 0.14)' },
    ];

    colCoords.forEach((c) => {
      const entry = top3[c.idx];
      const isFirst = c.idx === 0;
      const boxY = isFirst ? 132 : 162;
      const boxH = isFirst ? 248 : 218;
      const boxW = isFirst ? 268 : 238;
      podiumCtx.fillStyle = 'rgba(7, 17, 12, 0.88)';
      podiumCtx.fillRect(c.cx - boxW / 2, boxY, boxW, boxH);
      podiumCtx.fillStyle = c.bg;
      podiumCtx.fillRect(c.cx - boxW / 2, boxY, boxW, isFirst ? 60 : 52);
      podiumCtx.strokeStyle = c.accent;
      podiumCtx.lineWidth = isFirst ? 5 : 3.5;
      podiumCtx.strokeRect(c.cx - boxW / 2, boxY, boxW, boxH);

      podiumCtx.fillStyle = c.accent;
      podiumCtx.font = isFirst
        ? '800 28px "Plus Jakarta Sans", Arial, sans-serif'
        : '800 24px "Plus Jakarta Sans", Arial, sans-serif';
      podiumCtx.fillText(isFirst ? '★  1º LUGAR  ★' : c.label, c.cx, boxY + (isFirst ? 31 : 27));

      if (entry) {
        podiumCtx.fillStyle = entry.color || '#3b82f6';
        podiumCtx.beginPath();
        podiumCtx.arc(c.cx, boxY + (isFirst ? 104 : 96), isFirst ? 27 : 22, 0, Math.PI * 2);
        podiumCtx.fill();
        podiumCtx.strokeStyle = c.accent;
        podiumCtx.lineWidth = 3;
        podiumCtx.stroke();

        podiumCtx.fillStyle = '#ffffff';
        podiumCtx.font = isFirst
          ? '800 30px "Plus Jakarta Sans", Arial, sans-serif'
          : '700 26px "Plus Jakarta Sans", Arial, sans-serif';
        podiumCtx.fillText(entry.name.slice(0, 14), c.cx, boxY + (isFirst ? 160 : 146));

        podiumCtx.fillStyle = isFirst ? '#fde68a' : '#d6e8dc';
        podiumCtx.font = isFirst
          ? '800 29px "Plus Jakarta Sans", Arial, sans-serif'
          : '700 24px "Plus Jakarta Sans", Arial, sans-serif';
        podiumCtx.fillText(`${entry.score} pts`, c.cx, boxY + (isFirst ? 206 : 186));
      } else {
        podiumCtx.fillStyle = '#739180';
        podiumCtx.font = '600 22px "Plus Jakarta Sans", Arial, sans-serif';
        podiumCtx.fillText('Vaga livre', c.cx, boxY + (isFirst ? 148 : 132));
      }
    });

    podiumTex.needsUpdate = true;
  };
  updatePodium([]);

  // Painel Lateral 3D de Classificação Geral (4º lugar em diante) — integrado ao lado do Pódio
  const rankingCanvas = document.createElement('canvas');
  rankingCanvas.width = 768;
  rankingCanvas.height = 960;
  const rankingCtx = rankingCanvas.getContext('2d');
  const rankingTex = new THREE.CanvasTexture(rankingCanvas);
  rankingTex.colorSpace = THREE.SRGBColorSpace;
  rankingTex.anisotropy = 4;

  let rankingBoardHit!: THREE.Mesh;
  {
    const rbGroup = new THREE.Group();
    rbGroup.userData.noMerge = true;
    rbGroup.position.set(
      RECOGNITION_AREA_POS.rankingBoard.x,
      0,
      RECOGNITION_AREA_POS.rankingBoard.z
    );
    rbGroup.rotation.y = -Math.PI / 2; // Virado para o pátio (-X)
    S.add(rbGroup);

    // Base discreta alinhada com o pódio
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x16261e, roughness: 0.78 });
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x0f1f17,
      roughness: 0.55,
      metalness: 0.2,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xe9c46a,
      roughness: 0.35,
      metalness: 0.45,
    });
    const curb = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.14, 0.72), curbMat);
    curb.position.set(0, 0.07, -0.05);
    curb.receiveShadow = true;
    curb.castShadow = true;
    rbGroup.add(curb);

    // Suportes verticais laterais
    [-1.44, 1.44].forEach((lx) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 3.12, 0.14), frameMat);
      post.position.set(lx, 1.7, -0.32);
      post.castShadow = true;
      rbGroup.add(post);
    });

    // Corpo do painel
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.96, 2.74, 0.1), frameMat);
    back.position.set(0, 1.88, -0.32);
    back.castShadow = true;
    back.receiveShadow = true;
    rbGroup.add(back);

    const topTrim = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.09, 0.18), goldMat);
    topTrim.position.set(0, 3.29, -0.32);
    rbGroup.add(topTrim);

    const botTrim = new THREE.Mesh(new THREE.BoxGeometry(3.06, 0.06, 0.14), goldMat);
    botTrim.position.set(0, 0.5, -0.32);
    rbGroup.add(botTrim);

    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(2.74, 2.52),
      new THREE.MeshBasicMaterial({
        map: rankingTex,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    face.position.set(0, 1.88, -0.26);
    rbGroup.add(face);

    // Caixa invisível de clique/raycast
    rankingBoardHit = new THREE.Mesh(
      new THREE.BoxGeometry(3.1, 3.1, 0.5),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    rankingBoardHit.position.set(0, 1.75, -0.18);
    rankingBoardHit.userData.rankingBoard = true;
    rbGroup.add(rankingBoardHit);

    col(17.85, 18.92, 37.5, 40.9, 0, 3.2);
  }

  const updateRankingBoard = (entriesFrom4th: PodiumEntryVisual[], totalCount: number) => {
    if (!rankingCtx) return;
    const W = 768;
    const H = 960;
    const g = rankingCtx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0a1912');
    g.addColorStop(1, '#10241b');
    rankingCtx.fillStyle = g;
    rankingCtx.fillRect(0, 0, W, H);

    rankingCtx.strokeStyle = '#e9c46a';
    rankingCtx.lineWidth = 6;
    rankingCtx.strokeRect(14, 14, W - 28, H - 28);

    // Cabeçalho
    rankingCtx.fillStyle = 'rgba(233, 196, 106, 0.12)';
    rankingCtx.fillRect(22, 22, W - 44, 114);

    rankingCtx.fillStyle = '#e9c46a';
    rankingCtx.textAlign = 'center';
    rankingCtx.textBaseline = 'middle';
    rankingCtx.font = '800 32px "Plus Jakarta Sans", Arial, sans-serif';
    rankingCtx.fillText('CLASSIFICAÇÃO GERAL', W / 2, 62);

    rankingCtx.fillStyle = '#cde2d5';
    rankingCtx.font = '600 20px "Plus Jakarta Sans", Arial, sans-serif';
    const sub =
      totalCount > 0
        ? `A partir do 4º lugar · ${totalCount} participante${totalCount === 1 ? '' : 's'}`
        : 'A partir do 4º lugar · Ranking em tempo real';
    rankingCtx.fillText(sub, W / 2, 102);

    // Linha divisória
    rankingCtx.fillStyle = 'rgba(134, 239, 172, 0.25)';
    rankingCtx.fillRect(36, 144, W - 72, 2);

    if (entriesFrom4th.length === 0) {
      rankingCtx.fillStyle = '#8fb39d';
      rankingCtx.font = '700 26px "Plus Jakarta Sans", Arial, sans-serif';
      rankingCtx.fillText('Ainda não há participantes', W / 2, 430);
      rankingCtx.fillText('a partir do 4º lugar.', W / 2, 470);
      rankingCtx.fillStyle = '#6d8f7b';
      rankingCtx.font = '500 21px "Plus Jakarta Sans", Arial, sans-serif';
      rankingCtx.fillText('Conforme novos jogadores pontuarem,', W / 2, 540);
      rankingCtx.fillText('a tabela é atualizada automaticamente.', W / 2, 574);
    } else {
      const maxVisible = 10;
      const shown = entriesFrom4th.slice(0, maxVisible);
      const startY = 172;
      const rowH = 68;
      shown.forEach((entry, i) => {
        const rank = i + 4;
        const y = startY + i * rowH;
        rankingCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.015)';
        rankingCtx.fillRect(36, y, W - 72, rowH - 8);

        // Posição
        rankingCtx.fillStyle = '#e9c46a';
        rankingCtx.textAlign = 'left';
        rankingCtx.font = '800 26px "Plus Jakarta Sans", Arial, sans-serif';
        rankingCtx.fillText(`${rank}º`, 58, y + (rowH - 8) / 2);

        // Cor do participante
        rankingCtx.fillStyle = entry.color || '#3b82f6';
        rankingCtx.beginPath();
        rankingCtx.arc(138, y + (rowH - 8) / 2, 14, 0, Math.PI * 2);
        rankingCtx.fill();

        // Nome
        rankingCtx.fillStyle = '#f5efe2';
        rankingCtx.font = '700 26px "Plus Jakarta Sans", Arial, sans-serif';
        rankingCtx.fillText(entry.name.slice(0, 18), 170, y + (rowH - 8) / 2);

        // Pontuação
        rankingCtx.fillStyle = '#86efac';
        rankingCtx.textAlign = 'right';
        rankingCtx.font = '800 26px "Plus Jakarta Sans", Arial, sans-serif';
        rankingCtx.fillText(`${entry.score} pts`, W - 58, y + (rowH - 8) / 2);
      });

      if (entriesFrom4th.length > maxVisible) {
        const more = entriesFrom4th.length - maxVisible;
        rankingCtx.fillStyle = '#cde2d5';
        rankingCtx.textAlign = 'center';
        rankingCtx.font = '700 20px "Plus Jakarta Sans", Arial, sans-serif';
        rankingCtx.fillText(
          `+ ${more} participante${more === 1 ? '' : 's'} na lista completa`,
          W / 2,
          866
        );
      }
    }

    // Rodapé interativo
    rankingCtx.fillStyle = 'rgba(134, 239, 172, 0.14)';
    rankingCtx.fillRect(36, H - 72, W - 72, 44);
    rankingCtx.fillStyle = '#f5efe2';
    rankingCtx.textAlign = 'center';
    rankingCtx.font = '700 20px "Plus Jakarta Sans", Arial, sans-serif';
    rankingCtx.fillText('Aperte E ou clique para abrir e rolar a tabela', W / 2, H - 50);

    rankingTex.needsUpdate = true;
  };
  updateRankingBoard([], 0);

  // Galeria de Homenagem aos Professores — "NOSSA HOMENAGEM A QUEM NOS ENSINOU"
  // Estrutura preparada ao lado do Pódio e do Ranking (sem avatares ou nomes fictícios até o envio das fotos reais).
  let teacherGalleryHit!: THREE.Mesh;
  const teacherWaveTargets: Array<{ armPivot: THREE.Object3D; phase: number }> = [];
  {
    const tgGroup = new THREE.Group();
    tgGroup.userData.noMerge = true;
    tgGroup.position.set(
      RECOGNITION_AREA_POS.teacherGallery.x,
      0,
      RECOGNITION_AREA_POS.teacherGallery.z
    );
    tgGroup.rotation.y = -Math.PI / 2; // Virado para o pátio (-X)
    S.add(tgGroup);

    const deckStoneMat = new THREE.MeshStandardMaterial({ color: 0x22362a, roughness: 0.78 });
    const deckFloorMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.85 });
    const wallPanelMat = new THREE.MeshStandardMaterial({ color: 0x0f2118, roughness: 0.68 });
    const woodTrimMat = new THREE.MeshStandardMaterial({ color: 0x6e4726, roughness: 0.76 });
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xe9c46a,
      roughness: 0.36,
      metalness: 0.42,
    });
    const pedBaseMat = new THREE.MeshStandardMaterial({ color: 0x2a4033, roughness: 0.68 });
    const pedTopMat = new THREE.MeshStandardMaterial({ color: 0xd9cdb6, roughness: 0.62 });
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x3b2616, roughness: 0.95 });
    const leafMatA = new THREE.MeshStandardMaterial({ color: 0x2f7035, roughness: 0.82 });
    const leafMatB = new THREE.MeshStandardMaterial({ color: 0x4b9446, roughness: 0.8 });

    // Piso acolhedor nivelado ao solo (sem z-fighting)
    const deckBorder = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.06, 2.7), deckStoneMat);
    deckBorder.position.set(0, 0.03, 0);
    deckBorder.receiveShadow = true;
    tgGroup.add(deckBorder);

    const deckInner = new THREE.Mesh(new THREE.BoxGeometry(10.16, 0.04, 2.34), deckFloorMat);
    deckInner.position.set(0, 0.055, 0.06);
    deckInner.receiveShadow = true;
    tgGroup.add(deckInner);

    // Painel arquitetônico de fundo encostado ao muro leste
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.1, 3.25, 0.16), wallPanelMat);
    backWall.position.set(0, 1.68, -1.16);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    tgGroup.add(backWall);

    // Pilastras de madeira dividindo o espaço com harmonia
    [-4.95, -1.78, 1.78, 4.95].forEach((lx) => {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.45, 0.28), woodTrimMat);
      pil.position.set(lx, 1.78, -1.12);
      pil.castShadow = true;
      tgGroup.add(pil);
    });

    // Cornija superior com filete dourado
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(10.45, 0.16, 0.42), woodTrimMat);
    cornice.position.set(0, 3.48, -1.06);
    cornice.castShadow = true;
    tgGroup.add(cornice);

    const goldLine = new THREE.Mesh(new THREE.BoxGeometry(10.22, 0.05, 0.12), goldTrimMat);
    goldLine.position.set(0, 3.36, -0.96);
    tgGroup.add(goldLine);

    // Título superior: NOSSA HOMENAGEM A QUEM NOS ENSINOU
    const titleCv = document.createElement('canvas');
    titleCv.width = 1024;
    titleCv.height = 128;
    const titleCtx = titleCv.getContext('2d');
    if (titleCtx) {
      titleCtx.fillStyle = '#0b1b13';
      titleCtx.fillRect(0, 0, 1024, 128);
      titleCtx.strokeStyle = '#e9c46a';
      titleCtx.lineWidth = 5;
      titleCtx.strokeRect(8, 8, 1008, 112);
      titleCtx.fillStyle = '#f5efe2';
      titleCtx.textAlign = 'center';
      titleCtx.textBaseline = 'middle';
      titleCtx.font = '800 38px "Plus Jakarta Sans", Arial, sans-serif';
      titleCtx.fillText(TEACHER_TRIBUTE_TITLE, 512, 65);
    }
    const titleTex = new THREE.CanvasTexture(titleCv);
    titleTex.colorSpace = THREE.SRGBColorSpace;
    titleTex.anisotropy = 4;
    const titleSign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 0.62),
      new THREE.MeshBasicMaterial({
        map: titleTex,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    );
    titleSign.position.set(0, 2.94, -1.06);
    tgGroup.add(titleSign);

    // Placa central de agradecimento com a mensagem oficial completa
    const wrapCanvasLines = (
      ctx: CanvasRenderingContext2D,
      text: string,
      maxWidth: number
    ): string[] => {
      const words = text.split(' ');
      const lines: string[] = [];
      let cur = '';
      for (const w of words) {
        const test = cur ? `${cur} ${w}` : w;
        if (ctx.measureText(test).width > maxWidth && cur) {
          lines.push(cur);
          cur = w;
        } else {
          cur = test;
        }
      }
      if (cur) lines.push(cur);
      return lines;
    };

    const plaqueCv = document.createElement('canvas');
    plaqueCv.width = 960;
    plaqueCv.height = 540;
    const plaqueCtx = plaqueCv.getContext('2d');
    if (plaqueCtx) {
      const pg = plaqueCtx.createLinearGradient(0, 0, 0, 540);
      pg.addColorStop(0, '#f5efe2');
      pg.addColorStop(1, '#e8dec8');
      plaqueCtx.fillStyle = pg;
      plaqueCtx.fillRect(0, 0, 960, 540);

      plaqueCtx.strokeStyle = '#6e4726';
      plaqueCtx.lineWidth = 14;
      plaqueCtx.strokeRect(10, 10, 940, 520);
      plaqueCtx.strokeStyle = '#c99c41';
      plaqueCtx.lineWidth = 4;
      plaqueCtx.strokeRect(26, 26, 908, 488);

      plaqueCtx.fillStyle = '#1b3d2b';
      plaqueCtx.textAlign = 'center';
      plaqueCtx.textBaseline = 'middle';
      plaqueCtx.font = '800 28px "Plus Jakarta Sans", Arial, sans-serif';
      plaqueCtx.fillText('MENSAGEM DE GRATIDÃO', 480, 74);

      plaqueCtx.fillStyle = '#c99c41';
      plaqueCtx.fillRect(350, 98, 260, 4);

      plaqueCtx.fillStyle = '#1f2923';
      plaqueCtx.font = '600 27px Georgia, "Times New Roman", serif';
      const lines = wrapCanvasLines(plaqueCtx, `“${TEACHER_TRIBUTE_MESSAGE}”`, 810);
      const lineH = 42;
      const startY = 278 - ((lines.length - 1) * lineH) / 2;
      lines.forEach((ln, idx) => {
        plaqueCtx.fillText(ln, 480, startY + idx * lineH);
      });

      plaqueCtx.fillStyle = '#2d5a41';
      plaqueCtx.font = '700 20px "Plus Jakarta Sans", Arial, sans-serif';
      plaqueCtx.fillText('1º A Agro · 1º B Agro · Aperte E para ler em destaque', 480, 482);
    }
    const plaqueTex = new THREE.CanvasTexture(plaqueCv);
    plaqueTex.colorSpace = THREE.SRGBColorSpace;
    plaqueTex.anisotropy = 4;

    const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(3.16, 1.82, 0.1), woodTrimMat);
    plaqueFrame.position.set(0, 1.56, -1.04);
    plaqueFrame.castShadow = true;
    tgGroup.add(plaqueFrame);

    const plaqueFace = new THREE.Mesh(
      new THREE.PlaneGeometry(3.0, 1.68),
      new THREE.MeshBasicMaterial({
        map: plaqueTex,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    );
    plaqueFace.position.set(0, 1.56, -0.98);
    tgGroup.add(plaqueFace);

    // 4 nichos lado a lado (0 e 1 à esquerda da placa central; 2 e 3 à direita)
    // Proporção 3:4 alinhada às fotografias reais dos professores (sem distorção).
    const slotXs = [-4.08, -2.56, 2.56, 4.08].slice(0, TEACHER_TRIBUTE_RESERVED_SLOTS);
    const makeReservedFrameTex = (num: number, loadingName?: string) => {
      const cv = document.createElement('canvas');
      cv.width = 384;
      cv.height = 512;
      const ctx = cv.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#152b20';
        ctx.fillRect(0, 0, 384, 512);
        ctx.strokeStyle = 'rgba(233, 196, 106, 0.55)';
        ctx.lineWidth = 6;
        ctx.setLineDash(loadingName ? [] : [12, 10]);
        ctx.strokeRect(24, 24, 336, 464);
        ctx.setLineDash([]);

        ctx.strokeStyle = 'rgba(245, 239, 226, 0.45)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(192, 184, 42, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(192, 298, 74, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();

        ctx.fillStyle = '#e9c46a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 24px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(loadingName ? loadingName.toUpperCase() : `HOMENAGEM ${num}`, 192, 356);

        ctx.fillStyle = '#cde2d5';
        ctx.font = '600 18px "Plus Jakarta Sans", Arial, sans-serif';
        if (loadingName) {
          ctx.fillText('Carregando fotografia...', 192, 394);
        } else {
          ctx.fillText('Espaço reservado para', 192, 392);
          ctx.fillText('próxima fotografia', 192, 418);
        }
      }
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      return tex;
    };

    const makeTeacherNameplateTex = (name: string, role?: string) => {
      const cv = document.createElement('canvas');
      cv.width = 512;
      cv.height = 128;
      const ctx = cv.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#0b1b13';
        ctx.fillRect(0, 0, 512, 128);
        ctx.strokeStyle = '#e9c46a';
        ctx.lineWidth = 6;
        ctx.strokeRect(6, 6, 500, 116);
        ctx.fillStyle = '#f5efe2';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 44px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(name, 256, role ? 50 : 64);
        if (role) {
          ctx.fillStyle = '#e9c46a';
          ctx.font = '700 22px "Plus Jakarta Sans", Arial, sans-serif';
          ctx.fillText(role.toUpperCase(), 256, 94);
        }
      }
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      return tex;
    };

    slotXs.forEach((sx, idx) => {
      const teacher = TEACHER_TRIBUTES.find((t) => t.slotIndex === idx);

      // Moldura vertical 3:4 na parede
      const frameY = 1.92;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.26, 0.08), woodTrimMat);
      frame.position.set(sx, frameY, -1.04);
      frame.castShadow = true;
      tgGroup.add(frame);

      const innerGold = new THREE.Mesh(new THREE.BoxGeometry(0.90, 1.18, 0.02), goldTrimMat);
      innerGold.position.set(sx, frameY, -1.0);
      tgGroup.add(innerGold);

      const photoMat = new THREE.MeshBasicMaterial({
        map: makeReservedFrameTex(idx + 1, teacher?.name),
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      const photoPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 1.12), photoMat);
      photoPlane.position.set(sx, frameY, -0.98);
      tgGroup.add(photoPlane);

      if (teacher) {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          const cw = 768;
          const ch = 1024;
          const cv = document.createElement('canvas');
          cv.width = cw;
          cv.height = ch;
          const ctx = cv.getContext('2d');
          if (!ctx) return;
          ctx.fillStyle = '#102118';
          ctx.fillRect(0, 0, cw, ch);

          // Cover crop ancorado ao topo (preserva sempre o rosto e sem distorção)
          const iw = img.naturalWidth || cw;
          const ih = img.naturalHeight || ch;
          const scale = Math.max(cw / iw, ch / ih);
          const sw = cw / scale;
          const sh = ch / scale;
          const sxCrop = Math.max(0, (iw - sw) / 2);
          const syCrop = Math.max(0, (ih - sh) * 0.12);
          ctx.drawImage(img, sxCrop, syCrop, sw, sh, 0, 0, cw, ch);

          // Filete interno suave de acabamento
          ctx.strokeStyle = 'rgba(233, 196, 106, 0.35)';
          ctx.lineWidth = 6;
          ctx.strokeRect(3, 3, cw - 6, ch - 6);

          const tex = new THREE.CanvasTexture(cv);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          tex.needsUpdate = true;
          const oldMap = photoMat.map;
          photoMat.map = tex;
          photoMat.needsUpdate = true;
          oldMap?.dispose();
        };
        img.src = teacher.photoUrl;

        // Plaqueta dourada com o nome da professora logo abaixo da moldura
        const plateBack = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.04), goldTrimMat);
        plateBack.position.set(sx, 1.10, -1.04);
        tgGroup.add(plateBack);

        const plateFace = new THREE.Mesh(
          new THREE.PlaneGeometry(0.88, 0.21),
          new THREE.MeshBasicMaterial({
            map: makeTeacherNameplateTex(teacher.name, teacher.role),
            polygonOffset: true,
            polygonOffsetFactor: -2,
          })
        );
        plateFace.position.set(sx, 1.10, -1.015);
        tgGroup.add(plateFace);
      }

      // Pedestal baixo elegante sob cada nicho
      const pedBase = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.24, 0.72), pedBaseMat);
      pedBase.position.set(sx, 0.19, -0.58);
      pedBase.castShadow = true;
      pedBase.receiveShadow = true;
      tgGroup.add(pedBase);

      const pedTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.78), pedTopMat);
      pedTop.position.set(sx, 0.33, -0.58);
      pedTop.receiveShadow = true;
      tgGroup.add(pedTop);
    });

    // Jardineiras laterais discretas para acolhimento visual
    [-4.9, 4.9].forEach((px, idx) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.44, 0.76), woodTrimMat);
      box.position.set(px, 0.28, 0.56);
      box.castShadow = true;
      box.receiveShadow = true;
      tgGroup.add(box);

      const soil = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.06, 0.64), soilMat);
      soil.position.set(px, 0.5, 0.56);
      tgGroup.add(soil);

      const bushA = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.32, 0),
        idx === 0 ? leafMatA : leafMatB
      );
      bushA.position.set(px, 0.76, 0.56);
      bushA.castShadow = true;
      tgGroup.add(bushA);

      const bushB = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.22, 0),
        idx === 0 ? leafMatB : leafMatA
      );
      bushB.position.set(px + (idx === 0 ? 0.16 : -0.16), 0.68, 0.64);
      tgGroup.add(bushB);
    });

    // Hitbox invisível para clique/toque direto
    teacherGalleryHit = new THREE.Mesh(
      new THREE.BoxGeometry(10.0, 3.2, 0.9),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    teacherGalleryHit.position.set(0, 1.7, -0.82);
    teacherGalleryHit.userData.teacherGallery = true;
    tgGroup.add(teacherGalleryHit);

    // Colisor apenas no fundo/pedestais, mantendo circulação livre sobre o piso frontal
    col(17.7, 18.95, 24.5, 35.1, 0, 3.4);
  }

  // Trilha 3D de mini setinhas no chão guiando o jogador pelo caminho real até o destino (+Z local = frente)
  const gpsTrail: WorldRefs['gpsTrail'] = [];
  {
    const chevShape = new THREE.Shape();
    // Chevron simétrico em 2D: após rotateX(+PI/2), +y vira +Z (ponta frontal exata)
    chevShape.moveTo(0, 0.22);
    chevShape.lineTo(0.24, -0.06);
    chevShape.lineTo(0.145, -0.15);
    chevShape.lineTo(0, 0.02);
    chevShape.lineTo(-0.145, -0.15);
    chevShape.lineTo(-0.24, -0.06);
    chevShape.closePath();

    const chevGeo = new THREE.ShapeGeometry(chevShape);
    chevGeo.rotateX(Math.PI / 2);

    const tipShape = new THREE.Shape();
    tipShape.moveTo(0, 0.175);
    tipShape.lineTo(0.11, 0.045);
    tipShape.lineTo(0, 0.09);
    tipShape.lineTo(-0.11, 0.045);
    tipShape.closePath();
    const tipGeo = new THREE.ShapeGeometry(tipShape);
    tipGeo.rotateX(Math.PI / 2);
    tipGeo.translate(0, 0.008, 0);

    const rimGeo = chevGeo.clone();
    rimGeo.scale(1.16, 1, 1.16);
    rimGeo.translate(0, -0.006, 0);

    const TRAIL_COUNT = 18;
    for (let i = 0; i < TRAIL_COUNT; i++) {
      const g = new THREE.Group();
      g.userData.noMerge = true;
      g.visible = false;

      const rimMat = new THREE.MeshBasicMaterial({
        color: 0x09160f,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      });
      const mat = new THREE.MeshBasicMaterial({
        color: 0x4ade80,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      });
      const tipMat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -5,
        polygonOffsetUnits: -5,
      });

      const rimMesh = new THREE.Mesh(rimGeo, rimMat);
      rimMesh.renderOrder = 7;
      const bodyMesh = new THREE.Mesh(chevGeo, mat);
      bodyMesh.renderOrder = 8;
      const tipMesh = new THREE.Mesh(tipGeo, tipMat);
      tipMesh.renderOrder = 9;

      g.add(rimMesh, bodyMesh, tipMesh);
      S.add(g);
      gpsTrail.push({ g, mat, tipMat, rimMat });
    }
  }

  const gpsBeacon = new THREE.Group();
  gpsBeacon.userData.noMerge = true;
  gpsBeacon.visible = false;
  {
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x86efac,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 4.4, 12, 1, true), beamMat);
    beam.position.y = 2.2;
    const diamondMat = new THREE.MeshBasicMaterial({
      color: 0xe9c46a,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), diamondMat);
    diamond.scale.set(0.85, 1.35, 0.85);
    diamond.position.y = 3.25;
    diamond.name = 'gpsDiamond';

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 24), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    ring.name = 'gpsRing';

    gpsBeacon.add(beam, diamond, ring);
    gpsBeacon.renderOrder = 6;
    S.add(gpsBeacon);
  }

  // 6 Sementes Douradas escondidas pela escola
  const goldenSeeds: GoldenSeedRef[] = [];
  {
    const seedGroupRoot = new THREE.Group();
    seedGroupRoot.userData.noMerge = true;
    S.add(seedGroupRoot);

    const seedGeo = new THREE.OctahedronGeometry(0.28, 0);
    const seedMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.55,
    });
    const haloGeo = new THREE.TorusGeometry(0.38, 0.035, 6, 18);
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    GOLDEN_SEEDS.forEach((spec) => {
      const g = new THREE.Group();
      g.position.set(spec.x, 1.15, spec.z);
      const gem = new THREE.Mesh(seedGeo, seedMat);
      gem.scale.set(0.85, 1.25, 0.85);
      gem.castShadow = true;
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.rotation.x = Math.PI / 2;
      g.add(gem, halo);
      seedGroupRoot.add(g);
      goldenSeeds.push({
        id: spec.id,
        label: spec.label,
        x: spec.x,
        z: spec.z,
        mesh: g,
        collected: false,
      });
    });
  }

  // Espaço PROERD — Área Temática de Conscientização e Cidadania no Pátio Central
  // (Preserva integralmente o modelo 3D original do Leão Daren e suas missões!)
  let proerdMascot!: ProerdMascotRef;
  {
    const cx = PROERD_AREA_POS.x;
    const cz = PROERD_AREA_POS.z;
    const plazaYaw = 0.42; // Virado para quem circula entre o portão, as salas e a horta

    const tagProerd = <T extends THREE.Object3D>(obj: T): T => {
      obj.userData.proerd = true;
      return obj;
    };

    const plazaGroup = new THREE.Group();
    plazaGroup.userData.noMerge = true;
    plazaGroup.position.set(cx, 0, cz);
    plazaGroup.rotation.y = plazaYaw;
    S.add(plazaGroup);

    // Piso acolhedor de pedra/madeira com moldura botânica
    const stoneTrimMat = new THREE.MeshStandardMaterial({ color: 0x263a2e, roughness: 0.78 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.84 });
    const innerMat = new THREE.MeshStandardMaterial({ color: 0xd5c7ab, roughness: 0.86 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6f4728, roughness: 0.78 });
    const planterSoilMat = new THREE.MeshStandardMaterial({ color: 0x3b2616, roughness: 0.95 });
    const shrubMatA = new THREE.MeshStandardMaterial({ color: 0x2f7035, roughness: 0.82 });
    const shrubMatB = new THREE.MeshStandardMaterial({ color: 0x4b9446, roughness: 0.8 });
    const flowerGoldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 });

    const outerDeck = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.06, 4.9), stoneTrimMat);
    outerDeck.position.set(0, 0.03, 0);
    outerDeck.receiveShadow = true;
    plazaGroup.add(outerDeck);

    const innerDeck = new THREE.Mesh(new THREE.BoxGeometry(5.84, 0.066, 4.54), deckMat);
    innerDeck.position.set(0, 0.034, 0);
    innerDeck.receiveShadow = true;
    plazaGroup.add(innerDeck);

    const walkMat = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.07, 2.3), innerMat);
    walkMat.position.set(0, 0.036, 1.05);
    walkMat.receiveShadow = true;
    plazaGroup.add(walkMat);

    // 4 floreiras decorativas nos cantos integrando o espaço ao tema da escola/horta
    const planterSpots: [number, number][] = [
      [-2.48, -1.82],
      [2.48, -1.82],
      [-2.48, 1.82],
      [2.48, 1.82],
    ];
    planterSpots.forEach(([px, pz], idx) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 0.76), woodMat);
      box.position.set(px, 0.2, pz);
      box.castShadow = true;
      box.receiveShadow = true;
      plazaGroup.add(box);

      const soil = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.06, 0.66), planterSoilMat);
      soil.position.set(px, 0.36, pz);
      plazaGroup.add(soil);

      const bush1 = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 10, 8),
        idx % 2 === 0 ? shrubMatA : shrubMatB
      );
      bush1.scale.set(1.1, 0.9, 1.05);
      bush1.position.set(px - 0.08, 0.52, pz);
      bush1.castShadow = true;
      plazaGroup.add(bush1);

      const bush2 = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 8, 7),
        idx % 2 === 0 ? shrubMatB : shrubMatA
      );
      bush2.position.set(px + 0.14, 0.49, pz + 0.08);
      plazaGroup.add(bush2);

      const blossom = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), flowerGoldMat);
      blossom.position.set(px + 0.02, 0.68, pz - 0.03);
      plazaGroup.add(blossom);
    });

    // Pórtico discreto em madeira e ardósia identificando o Espaço PROERD
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e2f25, roughness: 0.65 });
    [-1.75, 1.75].forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.75, 0.16), pillarMat);
      pillar.position.set(px, 1.4, -1.62);
      pillar.castShadow = true;
      plazaGroup.add(pillar);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3.96, 0.58, 0.2), pillarMat);
    beam.position.set(0, 2.86, -1.62);
    beam.castShadow = true;
    plazaGroup.add(beam);

    const headerCv = document.createElement('canvas');
    headerCv.width = 768;
    headerCv.height = 128;
    const hCtx = headerCv.getContext('2d');
    if (hCtx) {
      hCtx.fillStyle = '#13261c';
      hCtx.fillRect(0, 0, 768, 128);
      hCtx.fillStyle = '#dc2626';
      hCtx.fillRect(0, 0, 768, 12);
      hCtx.fillStyle = '#e9c46a';
      hCtx.fillRect(0, 118, 768, 10);
      hCtx.textAlign = 'center';
      hCtx.textBaseline = 'middle';
      hCtx.fillStyle = '#f5efe2';
      hCtx.font = '800 44px "Bricolage Grotesque", "Plus Jakarta Sans", Arial, sans-serif';
      hCtx.fillText('ESPAÇO PROERD', 384, 52);
      hCtx.fillStyle = '#86efac';
      hCtx.font = '700 21px "Plus Jakarta Sans", Arial, sans-serif';
      hCtx.fillText('CONSCIENTIZAÇÃO · ESCOLHAS SAUDÁVEIS · CIDADANIA', 384, 93);
    }
    const headerTex = new THREE.CanvasTexture(headerCv);
    headerTex.colorSpace = THREE.SRGBColorSpace;
    headerTex.anisotropy = maxAnisotropy;
    const headerFaceMat = new THREE.MeshStandardMaterial({ map: headerTex, roughness: 0.45 });
    const headerFront = new THREE.Mesh(new THREE.PlaneGeometry(3.78, 0.5), headerFaceMat);
    headerFront.position.set(0, 2.86, -1.51);
    plazaGroup.add(headerFront);
    const headerBack = new THREE.Mesh(new THREE.PlaneGeometry(3.78, 0.5), headerFaceMat);
    headerBack.rotation.y = Math.PI;
    headerBack.position.set(0, 2.86, -1.73);
    plazaGroup.add(headerBack);

    // Banco acolhedor de convivência na lateral direita do espaço (sentável!)
    const benchGroup = new THREE.Group();
    benchGroup.position.set(2.26, 0.06, 0.08);
    benchGroup.rotation.y = -Math.PI / 2;
    const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.07, 0.44), woodMat);
    benchSeat.position.set(0, 0.44, 0);
    benchSeat.castShadow = true;
    const benchBack = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.34, 0.06), woodMat);
    benchBack.position.set(0, 0.72, -0.19);
    benchBack.rotation.x = -0.14;
    benchBack.castShadow = true;
    [-0.62, 0.62].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.4), pillarMat);
      leg.position.set(lx, 0.22, 0);
      benchGroup.add(leg);
    });
    benchGroup.add(benchSeat, benchBack);
    plazaGroup.add(benchGroup);

    // Registra o banco como assento interativo em coordenadas de mundo
    const cosY = Math.cos(plazaYaw);
    const sinY = Math.sin(plazaYaw);
    const toWorld = (lx: number, lz: number): [number, number] => [
      cx + lx * cosY + lz * sinY,
      cz - lx * sinY + lz * cosY,
    ];
    const [bsx, bsz] = toWorld(2.15, 0.08);
    seatSpots.push({ x: bsx, z: bsz, yaw: plazaYaw - Math.PI / 2 });

    // Posição de mundo do mascote Leão Daren no centro-fundo do tablado
    const [mx, mz] = toWorld(0, -0.45);
    const root = new THREE.Group();
    root.userData.noMerge = true;
    root.position.set(mx, 0.06, mz);
    root.rotation.y = plazaYaw;
    S.add(root);

    // Pedestal circular de boas-vindas (modelo original preservado)
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
    const redRimMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
    const goldRimMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.35,
      metalness: 0.25,
    });
    const baseDisc = tagProerd(new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.94, 0.14, 28), baseMat));
    baseDisc.position.y = 0.07;
    baseDisc.receiveShadow = true;
    baseDisc.castShadow = true;
    root.add(baseDisc);

    const rimRed = tagProerd(new THREE.Mesh(new THREE.TorusGeometry(0.87, 0.032, 8, 32), redRimMat));
    rimRed.rotation.x = Math.PI / 2;
    rimRed.position.y = 0.135;
    root.add(rimRed);

    const rimGold = tagProerd(new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.018, 6, 28), goldRimMat));
    rimGold.rotation.x = Math.PI / 2;
    rimGold.position.y = 0.142;
    root.add(rimGold);

    // Materiais do Leão do PROERD
    const furMat = new THREE.MeshStandardMaterial({ color: 0xe6a632, roughness: 0.72 });
    const muzzleMat = new THREE.MeshStandardMaterial({ color: 0xf7dca0, roughness: 0.76 });
    const maneMat = new THREE.MeshStandardMaterial({ color: 0x7c3f14, roughness: 0.85 });
    const maneInnerMat = new THREE.MeshStandardMaterial({ color: 0x9b521d, roughness: 0.82 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x15181e, roughness: 0.78 });
    const jeansMat = new THREE.MeshStandardMaterial({ color: 0x264b8c, roughness: 0.8 });
    const shoeRedMat = new THREE.MeshStandardMaterial({ color: 0xd62828, roughness: 0.55 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1d140e, roughness: 0.4 });
    const pinkMat = new THREE.MeshStandardMaterial({ color: 0xd97575, roughness: 0.65 });

    // Estampa nítida "PROERD" na camiseta preta
    const shirtCv = document.createElement('canvas');
    shirtCv.width = 256;
    shirtCv.height = 192;
    const sCtx = shirtCv.getContext('2d');
    if (sCtx) {
      sCtx.fillStyle = '#15181e';
      sCtx.fillRect(0, 0, 256, 192);
      // Faixa vermelha central estilizada
      sCtx.fillStyle = '#dc2626';
      sCtx.fillRect(14, 42, 228, 72);
      sCtx.strokeStyle = '#facc15';
      sCtx.lineWidth = 4;
      sCtx.strokeRect(18, 46, 220, 64);
      sCtx.fillStyle = '#ffffff';
      sCtx.textAlign = 'center';
      sCtx.textBaseline = 'middle';
      sCtx.font = '900 48px "Plus Jakarta Sans", Arial, sans-serif';
      sCtx.fillText('PROERD', 128, 80);
      sCtx.fillStyle = '#fde047';
      sCtx.font = '700 18px "Plus Jakarta Sans", Arial, sans-serif';
      sCtx.fillText('DIGA NÃO ÀS DROGAS', 128, 146);
    }
    const shirtTex = new THREE.CanvasTexture(shirtCv);
    shirtTex.colorSpace = THREE.SRGBColorSpace;
    shirtTex.anisotropy = maxAnisotropy;
    const shirtLogoMat = new THREE.MeshStandardMaterial({ map: shirtTex, roughness: 0.65 });

    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 0.14;
    root.add(bodyGroup);

    // Tênis esportivos vermelho/branco + pernas jeans
    [-0.17, 0.17].forEach((sx) => {
      const sole = tagProerd(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.36), whiteMat));
      sole.position.set(sx, 0.03, 0.05);
      sole.castShadow = true;
      bodyGroup.add(sole);

      const upper = tagProerd(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.11, 0.3), shoeRedMat));
      upper.position.set(sx, 0.11, 0.03);
      upper.castShadow = true;
      bodyGroup.add(upper);

      const toe = tagProerd(new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), whiteMat));
      toe.scale.set(0.95, 0.55, 0.8);
      toe.position.set(sx, 0.095, 0.17);
      bodyGroup.add(toe);

      const leg = tagProerd(new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.098, 0.48, 12), jeansMat));
      leg.position.set(sx, 0.39, 0);
      leg.castShadow = true;
      bodyGroup.add(leg);

      const cuff = tagProerd(new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.06, 12), new THREE.MeshStandardMaterial({ color: 0x3b65ad, roughness: 0.8 })));
      cuff.position.set(sx, 0.19, 0);
      bodyGroup.add(cuff);
    });

    // Quadril jeans + cinto dourado/preto
    const hips = tagProerd(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.27, 0.2, 16), jeansMat));
    hips.scale.set(1.08, 1, 0.85);
    hips.position.y = 0.68;
    hips.castShadow = true;
    bodyGroup.add(hips);

    // Cauda articulada com tufo na ponta
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.67, -0.2);
    bodyGroup.add(tailPivot);

    const tailSeg1 = tagProerd(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.36, 8), furMat));
    tailSeg1.rotation.x = -0.95;
    tailSeg1.position.set(0, -0.08, -0.15);
    tailSeg1.castShadow = true;
    tailPivot.add(tailSeg1);

    const tailSeg2 = tagProerd(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.3, 8), furMat));
    tailSeg2.rotation.x = -0.28;
    tailSeg2.position.set(0, 0.01, -0.34);
    tailPivot.add(tailSeg2);

    const tailTuft = tagProerd(new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), maneMat));
    tailTuft.scale.set(0.85, 1.25, 0.9);
    tailTuft.position.set(0, 0.15, -0.4);
    tailTuft.castShadow = true;
    tailPivot.add(tailTuft);

    // Tronco com camiseta preta PROERD
    const torso = tagProerd(new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.3, 0.58, 18), shirtMat));
    torso.scale.set(1.08, 1, 0.82);
    torso.position.y = 1.04;
    torso.castShadow = true;
    bodyGroup.add(torso);

    // Emblema PROERD na frente e atrás
    const frontBadge = tagProerd(new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.32), shirtLogoMat));
    frontBadge.position.set(0, 1.05, 0.258);
    bodyGroup.add(frontBadge);

    const backBadge = tagProerd(new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.28), shirtLogoMat));
    backBadge.rotation.y = Math.PI;
    backBadge.position.set(0, 1.05, -0.258);
    bodyGroup.add(backBadge);

    // Gola amarela discreta
    const collar = tagProerd(new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 8, 18), furMat));
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.32;
    bodyGroup.add(collar);

    // Braço Direito (acena com alegria para os alunos — lado -X quando olha +Z)
    const armRPivot = new THREE.Group();
    armRPivot.position.set(-0.34, 1.23, 0.02);
    armRPivot.rotation.set(-0.22, 0, -2.25);
    bodyGroup.add(armRPivot);

    const sleeveR = tagProerd(new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.095, 0.2, 12), shirtMat));
    sleeveR.position.set(0, -0.09, 0);
    sleeveR.castShadow = true;
    armRPivot.add(sleeveR);

    const armR = tagProerd(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.074, 0.36, 12), furMat));
    armR.position.set(0, -0.32, 0);
    armR.castShadow = true;
    armRPivot.add(armR);

    const pawR = tagProerd(new THREE.Mesh(new THREE.SphereGeometry(0.102, 12, 10), furMat));
    pawR.scale.set(1.05, 1.0, 0.78);
    pawR.position.set(0, -0.52, 0.01);
    pawR.castShadow = true;
    armRPivot.add(pawR);

    const padR = tagProerd(new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), muzzleMat));
    padR.scale.set(1, 0.9, 0.4);
    padR.position.set(0, -0.52, 0.07);
    armRPivot.add(padR);

    const thumbR = tagProerd(new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), furMat));
    thumbR.position.set(0.09, -0.49, 0.02);
    armRPivot.add(thumbR);

    // Braço Esquerdo (pose amigável com joinha)
    const armLPivot = new THREE.Group();
    armLPivot.position.set(0.34, 1.23, 0.02);
    armLPivot.rotation.set(-0.55, 0, 0.45);
    bodyGroup.add(armLPivot);

    const sleeveL = tagProerd(new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.095, 0.2, 12), shirtMat));
    sleeveL.position.set(0, -0.09, 0);
    sleeveL.castShadow = true;
    armLPivot.add(sleeveL);

    const armL = tagProerd(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.074, 0.34, 12), furMat));
    armL.position.set(0, -0.31, 0);
    armL.castShadow = true;
    armLPivot.add(armL);

    const pawL = tagProerd(new THREE.Mesh(new THREE.SphereGeometry(0.098, 12, 10), furMat));
    pawL.position.set(0, -0.49, 0.02);
    pawL.castShadow = true;
    armLPivot.add(pawL);

    const thumbL = tagProerd(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.1, 8), furMat));
    thumbL.rotation.x = 0.6;
    thumbL.position.set(-0.04, -0.44, 0.09);
    armLPivot.add(thumbL);

    // Cabeça do Leão + Juba exuberante em camadas
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.66, 0.02);
    bodyGroup.add(headGroup);

    // Anel traseiro da juba (base cheia)
    const maneBack = tagProerd(new THREE.Mesh(new THREE.SphereGeometry(0.45, 18, 14), maneMat));
    maneBack.scale.set(1.06, 1.08, 0.72);
    maneBack.position.set(0, 0.01, -0.09);
    maneBack.castShadow = true;
    headGroup.add(maneBack);

    // 14 tufos ao redor formando a juba clássica do Leão do PROERD
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const rad = 0.37 + (i % 2) * 0.04;
      const tuft = tagProerd(
        new THREE.Mesh(
          new THREE.SphereGeometry(0.145 + (i % 2) * 0.022, 10, 8),
          i % 2 === 0 ? maneMat : maneInnerMat
        )
      );
      tuft.position.set(Math.cos(ang) * rad, Math.sin(ang) * rad * 1.04, -0.02 + (i % 2) * 0.025);
      tuft.scale.set(1.05, 1.05, 0.78);
      tuft.castShadow = true;
      headGroup.add(tuft);
    }

    // Topete fofo no topo da juba
    const crownTuft = tagProerd(new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), maneInnerMat));
    crownTuft.scale.set(1.1, 1.25, 0.9);
    crownTuft.position.set(0, 0.42, 0.04);
    headGroup.add(crownTuft);

    // Rosto dourado
    const skull = tagProerd(new THREE.Mesh(new THREE.SphereGeometry(0.31, 18, 16), furMat));
    skull.scale.set(1.02, 0.98, 0.94);
    skull.position.set(0, 0.0, 0.06);
    skull.castShadow = true;
    headGroup.add(skull);

    // Orelhas redondas saindo da juba
    [-0.25, 0.25].forEach((ex) => {
      const ear = tagProerd(new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), furMat));
      ear.scale.set(1, 1.05, 0.52);
      ear.position.set(ex, 0.27, 0.06);
      headGroup.add(ear);
      const innerEar = tagProerd(new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), muzzleMat));
      innerEar.scale.set(1, 1, 0.45);
      innerEar.position.set(ex, 0.27, 0.095);
      headGroup.add(innerEar);
    });

    // Focinho creme + bochechas simpáticas
    const snout = tagProerd(new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12), muzzleMat));
    snout.scale.set(1.18, 0.82, 0.92);
    snout.position.set(0, -0.085, 0.29);
    headGroup.add(snout);

    [-0.08, 0.08].forEach((cx) => {
      const cheek = tagProerd(new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), muzzleMat));
      cheek.position.set(cx, -0.095, 0.34);
      headGroup.add(cheek);
    });

    const chin = tagProerd(new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), muzzleMat));
    chin.scale.set(1.1, 0.72, 0.85);
    chin.position.set(0, -0.175, 0.305);
    headGroup.add(chin);

    // Sorriso acolhedor
    const smile = tagProerd(new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.014, 6, 14, Math.PI), darkMat));
    smile.rotation.z = Math.PI;
    smile.position.set(0, -0.118, 0.388);
    headGroup.add(smile);

    const tongue = tagProerd(new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), pinkMat));
    tongue.scale.set(1.1, 0.55, 0.5);
    tongue.position.set(0, -0.165, 0.385);
    headGroup.add(tongue);

    // Nariz grande marrom escuro
    const nose = tagProerd(new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), darkMat));
    nose.scale.set(1.22, 0.82, 0.85);
    nose.position.set(0, -0.025, 0.415);
    headGroup.add(nose);

    // Olhos grandes expressivos + brilho + sobrancelhas amigáveis
    [-0.115, 0.115].forEach((ox) => {
      const eyeWhite = tagProerd(new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), whiteMat));
      eyeWhite.scale.set(0.88, 1.08, 0.55);
      eyeWhite.position.set(ox, 0.078, 0.305);
      headGroup.add(eyeWhite);

      const pupil = tagProerd(new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), darkMat));
      pupil.scale.set(0.88, 1.05, 0.5);
      pupil.position.set(ox * 0.96, 0.075, 0.332);
      headGroup.add(pupil);

      const shine = tagProerd(new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), whiteMat));
      shine.position.set(ox * 0.96 + 0.012, 0.092, 0.348);
      headGroup.add(shine);

      const brow = tagProerd(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.026, 0.03), maneMat));
      brow.position.set(ox, 0.165, 0.295);
      brow.rotation.z = ox < 0 ? 0.16 : -0.16;
      headGroup.add(brow);
    });

    // Placa educativa 1 (Modelo D.A.A.A.) à esquerda do mascote dentro do Espaço PROERD
    const signGroup = new THREE.Group();
    signGroup.userData.noMerge = true;
    signGroup.position.set(-1.68, 0.06, -0.32);
    signGroup.rotation.y = 0.36;
    plazaGroup.add(signGroup);

    const postMat = new THREE.MeshStandardMaterial({ color: 0x1e2f25, roughness: 0.55, metalness: 0.25 });
    [-0.54, 0.54].forEach((px) => {
      const post = tagProerd(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.046, 1.72, 10), postMat));
      post.position.set(px, 0.86, 0);
      post.castShadow = true;
      signGroup.add(post);
    });

    const boardFrame = tagProerd(new THREE.Mesh(new THREE.BoxGeometry(1.44, 1.04, 0.09), redRimMat));
    boardFrame.position.set(0, 1.38, 0);
    boardFrame.castShadow = true;
    signGroup.add(boardFrame);

    const signCv = document.createElement('canvas');
    signCv.width = 512;
    signCv.height = 360;
    const pCtx = signCv.getContext('2d');
    if (pCtx) {
      pCtx.fillStyle = '#0f1f17';
      pCtx.fillRect(0, 0, 512, 360);
      pCtx.fillStyle = '#dc2626';
      pCtx.fillRect(0, 0, 512, 88);
      pCtx.fillStyle = '#e9c46a';
      pCtx.fillRect(0, 88, 512, 8);
      pCtx.textAlign = 'center';
      pCtx.textBaseline = 'middle';
      pCtx.fillStyle = '#ffffff';
      pCtx.font = '900 50px "Plus Jakarta Sans", Arial, sans-serif';
      pCtx.fillText('PROERD', 256, 46);

      pCtx.fillStyle = '#fde047';
      pCtx.font = '700 20px "Plus Jakarta Sans", Arial, sans-serif';
      pCtx.fillText('MODELO DE DECISÃO RESPONSÁVEL', 256, 128);

      pCtx.fillStyle = '#f5efe2';
      pCtx.font = '800 30px "Plus Jakarta Sans", Arial, sans-serif';
      pCtx.fillText('Diga NÃO às drogas', 256, 178);
      pCtx.fillText('e à violência!', 256, 214);

      const letters = ['D', 'A', 'A', 'A'];
      const words = ['Definir', 'Analisar', 'Atuar', 'Avaliar'];
      letters.forEach((lt, idx) => {
        const bx = 76 + idx * 120;
        pCtx.fillStyle = '#183024';
        pCtx.fillRect(bx - 48, 250, 96, 56);
        pCtx.strokeStyle = '#e9c46a';
        pCtx.lineWidth = 2;
        pCtx.strokeRect(bx - 48, 250, 96, 56);
        pCtx.fillStyle = '#facc15';
        pCtx.font = '900 22px "Plus Jakarta Sans", Arial, sans-serif';
        pCtx.fillText(lt, bx, 270);
        pCtx.fillStyle = '#e6e0d0';
        pCtx.font = '600 13px "Plus Jakarta Sans", Arial, sans-serif';
        pCtx.fillText(words[idx], bx, 293);
      });

      pCtx.fillStyle = '#86efac';
      pCtx.font = '600 15px "Plus Jakarta Sans", Arial, sans-serif';
      pCtx.fillText('Converse com o Leão Daren (+10 pts)', 256, 334);
    }
    const signTex = new THREE.CanvasTexture(signCv);
    signTex.colorSpace = THREE.SRGBColorSpace;
    signTex.anisotropy = maxAnisotropy;
    const signFaceMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 });

    const signFront = tagProerd(new THREE.Mesh(new THREE.PlaneGeometry(1.34, 0.94), signFaceMat));
    signFront.position.set(0, 1.38, 0.048);
    signGroup.add(signFront);

    const signBack = tagProerd(new THREE.Mesh(new THREE.PlaneGeometry(1.34, 0.94), signFaceMat));
    signBack.rotation.y = Math.PI;
    signBack.position.set(0, 1.38, -0.048);
    signGroup.add(signBack);

    // Placa educativa 2 (6 Pilares de Cidadania & Convivência) à direita-fundo do mascote
    const signGroupR = new THREE.Group();
    signGroupR.userData.noMerge = true;
    signGroupR.position.set(1.56, 0.06, -0.92);
    signGroupR.rotation.y = -0.34;
    plazaGroup.add(signGroupR);

    [-0.5, 0.5].forEach((px) => {
      const post = tagProerd(new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 1.66, 10), postMat));
      post.position.set(px, 0.83, 0);
      post.castShadow = true;
      signGroupR.add(post);
    });
    const boardFrameR = tagProerd(
      new THREE.Mesh(
        new THREE.BoxGeometry(1.36, 0.98, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.55 })
      )
    );
    boardFrameR.position.set(0, 1.36, 0);
    boardFrameR.castShadow = true;
    signGroupR.add(boardFrameR);

    const pillarsCv = document.createElement('canvas');
    pillarsCv.width = 512;
    pillarsCv.height = 360;
    const rCtx = pillarsCv.getContext('2d');
    if (rCtx) {
      rCtx.fillStyle = '#0f1f17';
      rCtx.fillRect(0, 0, 512, 360);
      rCtx.fillStyle = '#2d6a4f';
      rCtx.fillRect(0, 0, 512, 74);
      rCtx.fillStyle = '#86efac';
      rCtx.fillRect(0, 74, 512, 6);
      rCtx.textAlign = 'center';
      rCtx.textBaseline = 'middle';
      rCtx.fillStyle = '#f5efe2';
      rCtx.font = '800 28px "Plus Jakarta Sans", Arial, sans-serif';
      rCtx.fillText('PILARES PARA A VIDA', 256, 38);

      const items = [
        '• Prevenção ao uso de drogas',
        '• Escolhas responsáveis no dia a dia',
        '• Saber lidar com pressão de grupo',
        '• Respeito, diálogo e cidadania',
        '• Amizades verdadeiras e saudáveis',
        '• Convivência escolar positiva',
      ];
      rCtx.textAlign = 'left';
      rCtx.font = '700 20px "Plus Jakarta Sans", Arial, sans-serif';
      items.forEach((txt, i) => {
        const y = 118 + i * 38;
        rCtx.fillStyle = i % 2 === 0 ? '#f5efe2' : '#d1fae5';
        rCtx.fillText(txt, 40, y);
      });
    }
    const pillarsTex = new THREE.CanvasTexture(pillarsCv);
    pillarsTex.colorSpace = THREE.SRGBColorSpace;
    pillarsTex.anisotropy = maxAnisotropy;
    const pillarsMat = new THREE.MeshStandardMaterial({ map: pillarsTex, roughness: 0.45 });
    const pillarsFront = tagProerd(new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.88), pillarsMat));
    pillarsFront.position.set(0, 1.36, 0.044);
    signGroupR.add(pillarsFront);
    const pillarsBack = tagProerd(new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.88), pillarsMat));
    pillarsBack.rotation.y = Math.PI;
    pillarsBack.position.set(0, 1.36, -0.044);
    signGroupR.add(pillarsBack);

    // Colisões discretas apenas nos objetos sólidos do Espaço PROERD (circulação livre no piso)
    col(mx - 0.82, mx + 0.82, mz - 0.82, mz + 0.82, 0, 2.3);
    const [slx, slz] = toWorld(-1.68, -0.32);
    col(slx - 0.65, slx + 0.65, slz - 0.45, slz + 0.45, 0, 2.0);
    const [srx, srz] = toWorld(1.56, -0.92);
    col(srx - 0.6, srx + 0.6, srz - 0.45, srz + 0.45, 0, 2.0);
    const [bx, bz] = toWorld(2.26, 0.08);
    col(bx - 0.42, bx + 0.42, bz - 0.72, bz + 0.72, 0, 0.9);

    proerdMascot = {
      pos: { x: mx, z: mz },
      root,
      bodyGroup,
      headGroup,
      armRPivot,
      armLPivot,
      tailPivot,
    };
  }

  // Indicadores 3D flutuantes discretos (substituem os antigos círculos grandes no chão!)
  // As marcações pintadas das quadras esportivas foram mantidas intactas.
  const interactPads: InteractPadRef[] = [];
  const footballMarkers: { courtIndex: 0 | 1; x: number; z: number }[] = [
    { courtIndex: 0, x: -24.0, z: -21.2 },
    { courtIndex: 1, x: -36.5, z: -21.6 },
  ];
  {
    const markerGroup = new THREE.Group();
    markerGroup.userData.noMerge = true;
    S.add(markerGroup);

    const markerTexCache = new Map<string, THREE.CanvasTexture>();
    const getMarkerTexture = (accentHex: string, glyph: string): THREE.CanvasTexture => {
      const key = `${accentHex}:${glyph}`;
      const existing = markerTexCache.get(key);
      if (existing) return existing;

      const cv = document.createElement('canvas');
      cv.width = 128;
      cv.height = 128;
      const ctx = cv.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, 128, 128);
        // Losango suave com sombra discreta
        ctx.save();
        ctx.translate(64, 54);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = 'rgba(11, 28, 20, 0.88)';
        ctx.strokeStyle = accentHex;
        ctx.lineWidth = 6;
        const s = 34;
        const r = 10;
        ctx.beginPath();
        ctx.moveTo(-s + r, -s);
        ctx.lineTo(s - r, -s);
        ctx.quadraticCurveTo(s, -s, s, -s + r);
        ctx.lineTo(s, s - r);
        ctx.quadraticCurveTo(s, s, s - r, s);
        ctx.lineTo(-s + r, s);
        ctx.quadraticCurveTo(-s, s, -s, s - r);
        ctx.lineTo(-s, -s + r);
        ctx.quadraticCurveTo(-s, -s, -s + r, -s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Seta/chevron sutil apontando para baixo
        ctx.fillStyle = accentHex;
        ctx.beginPath();
        ctx.moveTo(54, 102);
        ctx.lineTo(74, 102);
        ctx.lineTo(64, 118);
        ctx.closePath();
        ctx.fill();

        // Glifo central limpo
        ctx.fillStyle = '#f5efe2';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 32px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(glyph, 64, 55);
      }
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      markerTexCache.set(key, tex);
      return tex;
    };

    const addFloatingMarker = (
      x: number,
      z: number,
      baseY: number,
      accentHex: string,
      glyph: string,
      maxDist = 10.5,
      baseScale = 0.46
    ) => {
      const mat = new THREE.SpriteMaterial({
        map: getMarkerTexture(accentHex, glyph),
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(x, baseY, z);
      sprite.scale.set(baseScale, baseScale, 1);
      sprite.visible = false;
      sprite.userData.keep = true;
      markerGroup.add(sprite);
      interactPads.push({
        mesh: sprite,
        mat,
        x,
        baseY,
        z,
        baseScale,
        baseOpacity: 0.92,
        maxDist,
        phase: interactPads.length * 0.95,
      });
    };

    // Portões e entradas
    addFloatingMarker(18.1, 57.5, 1.85, '#86efac', 'E', 10);
    addFloatingMarker(-37.0, -15.4, 1.85, '#7dd3fc', 'E', 10);
    addFloatingMarker(-20.7, 10.75, 1.9, '#86efac', 'E', 10);
    addFloatingMarker(-46.35, 10.75, 1.9, '#7dd3fc', 'E', 10);
    addFloatingMarker(-48.0, 8.7, 1.82, '#7dd3fc', 'E', 8);
    // Espaço PROERD (Leão Daren no pátio central)
    addFloatingMarker(proerdMascot.pos.x, proerdMascot.pos.z, 2.55, '#facc15', '!', 14, 0.54);
    // Sino escolar
    addFloatingMarker(bellPos.x + 0.15, bellPos.z + 0.25, 2.15, '#e9c46a', 'E', 9);
    // Composteira e Torre de água
    addFloatingMarker(compostPos.x, compostPos.z, 1.65, '#d4a373', 'E', 10);
    addFloatingMarker(7.4, 6.8, 1.95, '#7dd3fc', 'E', 10);
    // Lousas dentro das Salas 1 e 2
    addFloatingMarker(-16.5, -5.5, 2.35, '#86efac', 'E', 8.5, 0.42);
    addFloatingMarker(-16.5, 6.3, 2.35, '#86efac', 'E', 8.5, 0.42);
    // Escolha de time/posição nas 2 quadras
    addFloatingMarker(-24.0, -21.2, 1.7, '#facc15', 'E', 11);
    addFloatingMarker(-36.5, -21.6, 1.7, '#facc15', 'E', 11);
    // Painel lateral de Classificação Geral (4º em diante) e Galeria dos Professores
    addFloatingMarker(17.35, RECOGNITION_AREA_POS.rankingBoard.z, 2.08, '#e9c46a', 'E', 12, 0.48);
    addFloatingMarker(15.95, RECOGNITION_AREA_POS.teacherGallery.z, 2.15, '#86efac', 'E', 13, 0.5);
  }

  return {
    scene: S,
    hemiLight,
    dirLight,
    doors,
    lockedDoors,
    chalkboards,
    exhibitionBoards,
    updateChalkboardText,
    updateExhibitionImage,
    updatePodium,
    updateRankingBoard,
    rankingBoardHit,
    teacherGalleryHit,
    gpsTrail,
    gpsBeacon,
    teacherWaveTargets,
    compostPos,
    bellPos,
    bellPivot,
    proerdMascot,
    interactPads,
    colliders: COL,
    telhado,
    rede,
    lab,
    tires,
    balls,
    rain,
    rainPositions,
    rainCount,
    actions: [],
    sprayCans,
    paintables,
    footballMarkers,
    goldenSeeds,
    seatSpots,
  };
}

export { createBadgeSprite };
