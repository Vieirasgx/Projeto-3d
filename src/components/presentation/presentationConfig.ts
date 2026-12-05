export type TextAnimationType =
  | 'typewriter'
  | 'bounce'
  | 'elastic'
  | 'slide-in'
  | 'zoom-in'
  | 'zoom-out'
  | 'fade-in'
  | 'glitch'
  | 'pop'
  | 'rotate-in'
  | 'wave'
  | 'shake'
  | 'split-text'
  | 'stagger'
  | 'blur-reveal';

export type TransitionEffectType =
  | 'light-curtain'
  | 'leaf-sweep'
  | 'zoom-flash'
  | 'diagonal-wipe'
  | 'soft-flash'
  | 'cinematic-fade';

export type ParticlePreset =
  | 'intro'
  | 'classroom-b'
  | 'classroom-a'
  | 'leaves'
  | 'garden-gold'
  | 'garden-sky'
  | 'finale';

export type PresentationSceneId =
  | 'intro'
  | 'sala-1'
  | 'sala-2'
  | 'horta-parte'
  | 'horta-principal'
  | 'horta-cima'
  | 'maquete';

export interface CameraKeyframe {
  /** Normalized progress within the scene (0 to 1). */
  at: number;
  pos: [number, number, number];
  lookAt: [number, number, number];
  fov?: number;
}

export interface PhotoSlotConfig {
  id: string;
  turma: '1º B Agro' | '1º A Agro';
  /**
   * Real photograph URL inside /public (e.g. '/assets/fotos/sala1-1b-agro.jpg').
   * Leave as null until the real student photo is provided — the UI renders a
   * clearly identified reservation card without inventing fake people/photos.
   */
  src: string | null;
  /** Expected file location to make replacing photos effortless later. */
  expectedPath: string;
  caption: string;
  alt: string;
  accent: 'green' | 'yellow' | 'blue';
}

export interface EnvironmentSceneConfig {
  id: Exclude<PresentationSceneId, 'intro' | 'maquete'>;
  kind: 'classroom' | 'garden';
  orderNumber: string;
  sceneName: string;
  stepLabel: string;
  environmentTitle: string;
  turmaBadge: string;
  punchline: string;
  subtitle: string;
  description: string;
  /**
   * Optional static screenshot of the 3D environment (if supplied later).
   * When null, the scene showcases the live real 3D world moving behind it.
   */
  environmentImage: string | null;
  expectedEnvImagePath: string;
  accentColor: string;
  accentSecondary: string;
  durationMs: number;
  /** When the real student photograph card(s) enter (in ms). */
  photoRevealMs: number;
  titleAnimation: TextAnimationType;
  punchlineAnimation: TextAnimationType;
  subtitleAnimation: TextAnimationType;
  descriptionAnimation: TextAnimationType;
  transitionEffect: TransitionEffectType;
  particlePreset: ParticlePreset;
  cameraTrack: CameraKeyframe[];
  showRoof?: boolean;
  showSombrite?: boolean;
  photos: PhotoSlotConfig[];
}

export interface ProgressStepItem {
  id: PresentationSceneId | 'jogar';
  label: string;
  shortLabel: string;
}

/** Official in-app visual identity title */
export const PROJECT_NAME = 'Cultivando o Futuro';

export const PROGRESS_STEPS: ProgressStepItem[] = [
  { id: 'intro', label: 'INTRO', shortLabel: 'Intro' },
  { id: 'sala-1', label: 'SALA 1', shortLabel: 'S1' },
  { id: 'sala-2', label: 'SALA 2', shortLabel: 'S2' },
  { id: 'horta-parte', label: 'HORTA', shortLabel: 'H1' },
  { id: 'horta-principal', label: 'HORTA PRINCIPAL', shortLabel: 'H2' },
  { id: 'horta-cima', label: 'HORTA SUPERIOR', shortLabel: 'H3' },
  { id: 'maquete', label: 'MAQUETE', shortLabel: '3D' },
  { id: 'jogar', label: 'JOGAR', shortLabel: 'Play' },
];

export const INTRO_SCENE_CONFIG = {
  id: 'intro' as const,
  sceneName: 'Entrada Cinematográfica',
  durationMs: 7800,
  primaryLine: 'PREPARE-SE PARA CONHECER NOSSO MUNDO!',
  secondaryLine: 'UM PROJETO FEITO POR NÓS!',
  cameraTrack: [
    { at: 0, pos: [44, 34, 62], lookAt: [-16, 2.2, 2], fov: 56 },
    { at: 0.55, pos: [28, 21, 44], lookAt: [-16, 2.0, 2], fov: 50 },
    { at: 1, pos: [14, 12, 28], lookAt: [-18, 1.8, 0], fov: 46 },
  ] as CameraKeyframe[],
};

/**
 * EXACT 5 environments requested, in mandatory order:
 * 1. Sala 1 — 1º B Agro
 * 2. Sala 2 — 1º A Agro
 * 3. Horta da parte
 * 4. Horta principal
 * 5. Horta da parte de cima
 *
 * Para adicionar as fotos reais futuramente, basta salvar os arquivos em
 * /public/assets/fotos/ e preencher o campo `src` abaixo com o caminho correspondente.
 */
export const ENVIRONMENT_SCENES: EnvironmentSceneConfig[] = [
  {
    id: 'sala-1',
    kind: 'classroom',
    orderNumber: '01',
    sceneName: 'Cena 1 — Sala 1',
    stepLabel: 'SALA 1',
    environmentTitle: 'SALA 1 — 1º B AGRO',
    turmaBadge: '1º B Agro',
    punchline: 'OLHA SÓ ESSE LUGAR!',
    subtitle: 'Aqui é onde o 1º B Agro marca presença!',
    description:
      'Onde as ideias começam no quadro, os planejamentos ganham forma e a turma organiza cada etapa do projeto.',
    environmentImage: null,
    expectedEnvImagePath: '/assets/fotos/env-sala1-3d.jpg',
    accentColor: '#4ade80',
    accentSecondary: '#facc15',
    durationMs: 9200,
    photoRevealMs: 2250,
    titleAnimation: 'elastic',
    punchlineAnimation: 'pop',
    subtitleAnimation: 'typewriter',
    descriptionAnimation: 'fade-in',
    transitionEffect: 'light-curtain',
    particlePreset: 'classroom-b',
    showRoof: true,
    showSombrite: true,
    // Enters right through Sala 1's open interior doorway (x = -27.25) into the expanded room
    cameraTrack: [
      { at: 0, pos: [-27.25, 1.72, 0.55], lookAt: [-24.5, 1.45, -5.5], fov: 58 },
      { at: 0.24, pos: [-27.25, 1.82, -2.75], lookAt: [-20.0, 1.48, -5.5], fov: 56 },
      { at: 0.58, pos: [-29.0, 2.08, -7.35], lookAt: [-16.1, 1.45, -5.5], fov: 54 },
      { at: 1, pos: [-23.1, 1.76, -4.05], lookAt: [-16.1, 1.52, -5.5], fov: 50 },
    ],
    photos: [
      {
        id: 'foto-sala1-1b',
        turma: '1º B Agro',
        src: null,
        expectedPath: '/assets/fotos/sala1-1b-agro.jpg',
        caption: 'Turma 1º B Agro em ação na Sala 1',
        alt: 'Fotografia real dos alunos do 1º B Agro trabalhando na Sala 1',
        accent: 'green',
      },
    ],
  },
  {
    id: 'sala-2',
    kind: 'classroom',
    orderNumber: '02',
    sceneName: 'Cena 2 — Sala 2',
    stepLabel: 'SALA 2',
    environmentTitle: 'SALA 2 — 1º A AGRO',
    turmaBadge: '1º A Agro',
    punchline: 'AGORA A COISA FICOU SÉRIA!',
    subtitle: 'E aqui é a vez do 1º A Agro!',
    description:
      'Criatividade, trabalho em equipe e muita dedicação para transformar conhecimento de sala em prática no campo.',
    environmentImage: null,
    expectedEnvImagePath: '/assets/fotos/env-sala2-3d.jpg',
    accentColor: '#38bdf8',
    accentSecondary: '#facc15',
    durationMs: 9200,
    photoRevealMs: 2250,
    titleAnimation: 'glitch',
    punchlineAnimation: 'shake',
    subtitleAnimation: 'slide-in',
    descriptionAnimation: 'blur-reveal',
    transitionEffect: 'diagonal-wipe',
    particlePreset: 'classroom-a',
    showRoof: true,
    showSombrite: true,
    // Crosses the corridor and enters right through Sala 2's open doorway (x = -27.25)
    cameraTrack: [
      { at: 0, pos: [-27.25, 1.74, -0.35], lookAt: [-24.5, 1.46, 6.3], fov: 58 },
      { at: 0.24, pos: [-27.25, 1.84, 3.25], lookAt: [-20.0, 1.48, 6.3], fov: 56 },
      { at: 0.58, pos: [-29.0, 2.08, 8.1], lookAt: [-16.1, 1.46, 6.3], fov: 54 },
      { at: 1, pos: [-22.8, 1.76, 4.9], lookAt: [-16.1, 1.52, 6.3], fov: 50 },
    ],
    photos: [
      {
        id: 'foto-sala2-1a',
        turma: '1º A Agro',
        src: null,
        expectedPath: '/assets/fotos/sala2-1a-agro.jpg',
        caption: 'Turma 1º A Agro em ação na Sala 2',
        alt: 'Fotografia real dos alunos do 1º A Agro trabalhando na Sala 2',
        accent: 'blue',
      },
    ],
  },
  {
    id: 'horta-parte',
    kind: 'garden',
    orderNumber: '03',
    sceneName: 'Cena 3 — Horta da Parte',
    stepLabel: 'HORTA',
    environmentTitle: 'HORTA DA PARTE',
    turmaBadge: '1º B Agro · 1º A Agro',
    punchline: 'PARTIU CONHECER A HORTA!',
    subtitle: 'É aqui que a aprendizagem sai do papel e vai para a prática!',
    description:
      'Canteiros em pneus reutilizados ao lado das salas, cuidando de cada muda com sustentabilidade e parceria.',
    environmentImage: null,
    expectedEnvImagePath: '/assets/fotos/env-horta-parte-3d.jpg',
    accentColor: '#4ade80',
    accentSecondary: '#38bdf8',
    durationMs: 10200,
    photoRevealMs: 2450,
    titleAnimation: 'split-text',
    punchlineAnimation: 'rotate-in',
    subtitleAnimation: 'wave',
    descriptionAnimation: 'fade-in',
    transitionEffect: 'leaf-sweep',
    particlePreset: 'leaves',
    showRoof: true,
    showSombrite: true,
    // Approach & smooth glide across the recycled tire garden (x = -28.8 .. -9.6, z = -11)
    cameraTrack: [
      { at: 0, pos: [-34.0, 5.2, -21.2], lookAt: [-19.2, 0.7, -10.8], fov: 54 },
      { at: 0.48, pos: [-22.4, 2.75, -16.8], lookAt: [-18.6, 0.55, -10.8], fov: 50 },
      { at: 1, pos: [-11.8, 2.45, -16.4], lookAt: [-20.0, 0.65, -10.8], fov: 48 },
    ],
    photos: [
      {
        id: 'foto-horta-parte-1b',
        turma: '1º B Agro',
        src: null,
        expectedPath: '/assets/fotos/horta-parte-1b-agro.jpg',
        caption: '1º B Agro — Cuidado nos canteiros',
        alt: 'Fotografia real dos alunos do 1º B Agro na Horta da Parte',
        accent: 'green',
      },
      {
        id: 'foto-horta-parte-1a',
        turma: '1º A Agro',
        src: null,
        expectedPath: '/assets/fotos/horta-parte-1a-agro.jpg',
        caption: '1º A Agro — Mão na terra',
        alt: 'Fotografia real dos alunos do 1º A Agro na Horta da Parte',
        accent: 'blue',
      },
    ],
  },
  {
    id: 'horta-principal',
    kind: 'garden',
    orderNumber: '04',
    sceneName: 'Cena 4 — Horta Principal',
    stepLabel: 'HORTA PRINCIPAL',
    environmentTitle: 'HORTA PRINCIPAL',
    turmaBadge: '1º B Agro · 1º A Agro',
    punchline: 'É AQUI QUE A MÁGICA ACONTECE!',
    subtitle: 'Plantando ideias, cultivando conhecimento!',
    description:
      'O coração verde da escola: cinco canteiros produtivos, irrigação ligada à torre de água e estação de compostagem.',
    environmentImage: null,
    expectedEnvImagePath: '/assets/fotos/env-horta-principal-3d.jpg',
    accentColor: '#facc15',
    accentSecondary: '#4ade80',
    durationMs: 10400,
    photoRevealMs: 2550,
    titleAnimation: 'zoom-out',
    punchlineAnimation: 'bounce',
    subtitleAnimation: 'stagger',
    descriptionAnimation: 'fade-in',
    transitionEffect: 'zoom-flash',
    particlePreset: 'garden-gold',
    showRoof: true,
    showSombrite: true,
    // Overflight descending gently toward the 5 raised beds & underneath the sombrite
    cameraTrack: [
      { at: 0, pos: [21.5, 13.4, 11.5], lookAt: [4.6, 0.8, -5.6], fov: 53 },
      { at: 0.46, pos: [14.6, 5.6, 5.8], lookAt: [4.6, 0.7, -5.6], fov: 50 },
      { at: 1, pos: [10.4, 2.05, 1.35], lookAt: [3.2, 0.55, -6.4], fov: 50 },
    ],
    photos: [
      {
        id: 'foto-horta-principal-1b',
        turma: '1º B Agro',
        src: null,
        expectedPath: '/assets/fotos/horta-principal-1b-agro.jpg',
        caption: '1º B Agro — Plantio e manejo',
        alt: 'Fotografia real dos alunos do 1º B Agro na Horta Principal',
        accent: 'yellow',
      },
      {
        id: 'foto-horta-principal-1a',
        turma: '1º A Agro',
        src: null,
        expectedPath: '/assets/fotos/horta-principal-1a-agro.jpg',
        caption: '1º A Agro — Colheita e irrigação',
        alt: 'Fotografia real dos alunos do 1º A Agro na Horta Principal',
        accent: 'green',
      },
    ],
  },
  {
    id: 'horta-cima',
    kind: 'garden',
    orderNumber: '05',
    sceneName: 'Cena 5 — Horta da Parte de Cima',
    stepLabel: 'HORTA SUPERIOR',
    environmentTitle: 'HORTA DA PARTE DE CIMA',
    turmaBadge: '1º B Agro · 1º A Agro',
    punchline: 'ISSO AQUI É TRABALHO DE VERDADE!',
    subtitle: 'Mais um cantinho onde o aprendizado acontece!',
    description:
      'Cultivo protegido com tela sombrite para cuidar das hortaliças mais sensíveis contra o sol forte e o vento.',
    environmentImage: null,
    expectedEnvImagePath: '/assets/fotos/env-horta-cima-3d.jpg',
    accentColor: '#38bdf8',
    accentSecondary: '#4ade80',
    durationMs: 10600,
    photoRevealMs: 2650,
    titleAnimation: 'zoom-in',
    punchlineAnimation: 'elastic',
    subtitleAnimation: 'blur-reveal',
    descriptionAnimation: 'slide-in',
    transitionEffect: 'soft-flash',
    particlePreset: 'garden-sky',
    showRoof: true,
    showSombrite: true,
    // Rises slowly to high overhead angle, then dives gently closer to the open entrance
    cameraTrack: [
      { at: 0, pos: [-38.5, 3.9, -23.5], lookAt: [-45.7, 0.9, -37.5], fov: 52 },
      { at: 0.36, pos: [-33.2, 16.8, -21.2], lookAt: [-45.7, 0.8, -38.5], fov: 50 },
      { at: 0.68, pos: [-40.4, 8.8, -25.0], lookAt: [-45.7, 0.8, -38.5], fov: 49 },
      { at: 1, pos: [-45.3, 2.08, -26.8], lookAt: [-45.7, 0.65, -39.5], fov: 52 },
    ],
    photos: [
      {
        id: 'foto-horta-cima-1b',
        turma: '1º B Agro',
        src: null,
        expectedPath: '/assets/fotos/horta-cima-1b-agro.jpg',
        caption: '1º B Agro — Cultivo protegido',
        alt: 'Fotografia real dos alunos do 1º B Agro na Horta da Parte de Cima',
        accent: 'green',
      },
      {
        id: 'foto-horta-cima-1a',
        turma: '1º A Agro',
        src: null,
        expectedPath: '/assets/fotos/horta-cima-1a-agro.jpg',
        caption: '1º A Agro — Dedicação diária',
        alt: 'Fotografia real dos alunos do 1º A Agro na Horta da Parte de Cima',
        accent: 'blue',
      },
    ],
  },
];

export const FINAL_MAQUETTE_CONFIG = {
  id: 'maquete' as const,
  sceneName: 'Cena Final — A Maquete Completa',
  stepLabel: 'MAQUETE',
  /** Total choreographed camera sweep duration (scene holds gracefully at end for CTA click). */
  cameraDurationMs: 11200,
  /** Sub-captions shown unobtrusively during the pure 3D close-up -> sweep -> pullback. */
  sweepStages: [
    { at: 0.0, label: 'Close-up da Horta Principal' },
    { at: 0.24, label: 'Percorrendo as Salas de Aula' },
    { at: 0.48, label: 'Sobrevoando as Hortas e Quadras' },
    { at: 0.72, label: 'Revelando a Maquete Completa' },
  ],
  /** Multi-keyframe smooth sweep ending in stabilized full-maquette overview. */
  cameraTrack: [
    { at: 0.0, pos: [11.2, 2.6, 2.5], lookAt: [4.6, 0.8, -5.4], fov: 48 },
    { at: 0.22, pos: [-3.8, 9.6, 18.2], lookAt: [-21.0, 1.5, 0.4], fov: 50 },
    { at: 0.45, pos: [-37.5, 16.5, 14.5], lookAt: [-23.5, 1.2, -10.0], fov: 52 },
    { at: 0.66, pos: [-32.0, 26.5, -2.5], lookAt: [-16.5, 1.0, -14.0], fov: 53 },
    { at: 0.86, pos: [38.0, 44.5, 62.0], lookAt: [-17.5, 1.0, 2.0], fov: 52 },
    { at: 1.0, pos: [32.5, 41.5, 68.0], lookAt: [-17.5, 1.0, 2.0], fov: 50 },
  ] as CameraKeyframe[],
  impactWords: ['TUDO...', 'COMEÇA...', 'AQUI.'] as const,
  complementaryLine:
    'Um espaço de aprendizado, trabalho e dedicação. Cada ambiente conta uma parte da nossa história.',
  closingMantra: 'NOSSA ESCOLA. NOSSO TRABALHO. NOSSA HISTÓRIA.',
  ctaLabel: 'ENTRAR NO MUNDO 3D',
};

export const SCENE_SEQUENCE: PresentationSceneId[] = [
  'intro',
  'sala-1',
  'sala-2',
  'horta-parte',
  'horta-principal',
  'horta-cima',
  'maquete',
];
