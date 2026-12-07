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
  | 'salas'
  | 'casinha-pneus'
  | 'horta-principal'
  | 'viveiros'
  | 'professores'
  | 'maquete';

export interface CameraKeyframe {
  /** Normalized progress within the scene (0 to 1). */
  at: number;
  pos: [number, number, number];
  lookAt: [number, number, number];
  fov?: number;
}

export interface CarouselPhotoItem {
  id: string;
  src: string;
  caption: string;
  alt: string;
  /** CSS object-position value keeping faces and key subjects well framed. */
  objectPosition?: string;
}

export interface PhotoSlotConfig {
  id: string;
  /** Display label in card footer (e.g. joint class title or unified gallery label). */
  turma: string;
  /**
   * Real photograph URL inside /public.
   * Leave as null until the real student photo is provided — the UI renders a
   * clearly identified reservation card without inventing fake people/photos.
   */
  src: string | null;
  /** Optional multi-photo real gallery displayed as an animated auto-rotating carousel. */
  carousel?: CarouselPhotoItem[];
  /** Auto-advance interval in milliseconds when `carousel` has multiple photos. */
  carouselIntervalMs?: number;
  /** Darken and fade out completely near the end of the final slide instead of wrapping right before scene end. */
  carouselFadeOutOnEnd?: boolean;
  /** Expected file location to make replacing photos effortless later. */
  expectedPath: string;
  caption: string;
  alt: string;
  accent: 'green' | 'yellow' | 'blue';
  /** Optional custom copy when src is null (e.g. joint class photo slot). */
  emptyTitle?: string;
  emptyHint?: string;
}

/**
 * Unified real activity photograph carousel for the Horta Principal scene.
 * Preserves authentic student photographs without split per-class attribution cards.
 */
const HORTA_UNIFIED_GALLERY: CarouselPhotoItem[] = [
  {
    id: 'horta-plantio',
    src: '/assets/aistudio/IMG-20261205-WA0069_00bd6deb.jpg',
    caption: 'Plantio das mudinhas de alface e rega nos pneus',
    alt: 'Estudantes plantando mudas de alface no canteiro e regando os pneus',
    objectPosition: '50% 34%',
  },
  {
    id: 'horta-turma-couve',
    src: '/assets/aistudio/IMG-20261205-WA0067_b09aa8c1.jpg',
    caption: 'Professora e turma cuidando dos canteiros de couve',
    alt: 'Professora e estudantes cuidando dos pés de couve sob o sombrite',
    objectPosition: '50% 40%',
  },
  {
    id: 'horta-muda-mao',
    src: '/assets/aistudio/IMG-20261205-WA0063_d2916a6c.jpg',
    caption: 'Mãos na terra · mudinha pronta para o plantio',
    alt: 'Close-up das mãos com terra segurando uma muda de alface pronta para o plantio',
    objectPosition: '50% 60%',
  },
  {
    id: 'horta-equipe-ferramentas',
    src: '/assets/aistudio/IMG-20261205-WA0068_c77a140b.jpg',
    caption: 'Equipe com ferramentas e carrinho de mão na horta',
    alt: 'Quatro estudantes com ferramentas e carrinho de mão ao lado dos pneus da horta',
    objectPosition: '50% 22%',
  },
  {
    id: 'horta-colheita-couve',
    src: '/assets/aistudio/IMG-20261205-WA0064_67b9d5e0.jpg',
    caption: 'Colheita de couve fresca sob a tela sombrite',
    alt: 'Canteiro de couve sob sombrite com folhas colhidas e estudantes trabalhando ao fundo',
    objectPosition: '50% 32%',
  },
  {
    id: 'horta-manejo',
    src: '/assets/aistudio/IMG-20261205-WA0066_66367f6e.jpg',
    caption: 'Manejo e cuidado diário nos canteiros elevados',
    alt: 'Trabalho de manejo no canteiro de couve com balde vermelho sob a tela sombrite',
    objectPosition: '50% 36%',
  },
  {
    id: 'horta-bacia-colheita',
    src: '/assets/aistudio/IMG-20261205-WA0065_94897fe6.jpg',
    caption: 'Bacia cheia · fruto do nosso trabalho na horta',
    alt: 'Professora e estudante sorrindo segurando a bacia vermelha da colheita',
    objectPosition: '50% 22%',
  },
];

export interface EnvironmentSceneConfig {
  id: Exclude<PresentationSceneId, 'intro' | 'maquete'>;
  kind: 'classroom' | 'garden';
  orderNumber: string;
  sceneName: string;
  stepLabel: string;
  headerTag: string;
  environmentTitle: string;
  turmaBadge?: string;
  punchline: string;
  /** Emotional collective message displayed during this environment's close-up. */
  subtitle: string;
  /** Optional emotional message shown once the unified photo carousel enters. */
  carouselQuote?: string;
  description: string;
  environmentImage: string | null;
  expectedEnvImagePath: string;
  accentColor: string;
  accentSecondary: string;
  durationMs: number;
  /** When the real photograph card / carousel enters (in ms). */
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
  { id: 'salas', label: 'SALAS', shortLabel: 'Salas' },
  { id: 'casinha-pneus', label: 'PNEUS', shortLabel: 'Pneus' },
  { id: 'horta-principal', label: 'HORTA', shortLabel: 'Horta' },
  { id: 'viveiros', label: 'VIVEIROS', shortLabel: 'Viveiros' },
  { id: 'professores', label: 'PROFESSORES', shortLabel: 'Profs' },
  { id: 'maquete', label: 'MAQUETE', shortLabel: '3D' },
  { id: 'jogar', label: 'JOGAR', shortLabel: 'Play' },
];

export const INTRO_SCENE_CONFIG = {
  id: 'intro' as const,
  sceneName: 'Entrada Cinematográfica',
  durationMs: 5400,
  primaryLine: 'PREPARE-SE PARA CONHECER NOSSO MUNDO!',
  secondaryLine: 'UM PROJETO FEITO POR NÓS!',
  cameraTrack: [
    { at: 0, pos: [40, 30, 56], lookAt: [-16, 2.2, 2], fov: 55 },
    { at: 0.55, pos: [24, 18, 38], lookAt: [-16, 2.0, 2], fov: 50 },
    { at: 1, pos: [12, 11, 24], lookAt: [-18, 1.8, 0], fov: 46 },
  ] as CameraKeyframe[],
};

/**
 * Sequência cinematográfica atualizada (sem a horta da parte superior, preservada no mundo 3D):
 * 1. Salas de Aula (close-up suave unindo 1º B Agro e 1º A Agro + foto única conjunta)
 * 2. Casinha e Pneus (aproximação, detalhes reais dos pneus ao redor e afastamento)
 * 3. Horta Principal (carrossel único e contínuo com as fotos reais disponíveis)
 * 4. Viveiros, Água e Compostagem (detalhes reais de irrigação, composteira e cultivo)
 *
 * Para inserir a foto conjunta das turmas nas salas, salve em
 * /public/assets/fotos/turmas-unidas-1a-1b-agro.jpg e atualize `src` abaixo.
 */
export const ENVIRONMENT_SCENES: EnvironmentSceneConfig[] = [
  {
    id: 'salas',
    kind: 'classroom',
    orderNumber: '01',
    sceneName: 'Cena 1 — Nossas Salas de Aula',
    stepLabel: 'SALAS',
    headerTag: 'União das turmas · 3D ao vivo',
    environmentTitle: 'NOSSAS SALAS DE AULA',
    turmaBadge: '1º A Agro • 1º B Agro',
    punchline: 'A UNIÃO FAZ PARTE DE NÓS',
    subtitle:
      'Cada aprendizado, cada esforço e cada sonho fazem parte da história que construímos juntos.',
    description:
      'Sala 1 (1º B Agro) e Sala 2 (1º A Agro) como um só espaço de encontro, onde as duas turmas planejam, compartilham ideias e crescem lado a lado.',
    environmentImage: null,
    expectedEnvImagePath: '/assets/fotos/env-salas-3d.jpg',
    accentColor: '#4ade80',
    accentSecondary: '#facc15',
    durationMs: 9800,
    photoRevealMs: 1850,
    titleAnimation: 'elastic',
    punchlineAnimation: 'pop',
    subtitleAnimation: 'blur-reveal',
    descriptionAnimation: 'fade-in',
    transitionEffect: 'light-curtain',
    particlePreset: 'classroom-b',
    // Mantém o telhado visível e percorre apenas o interior pronto das Salas 1 e 2 pela porta única alinhada (-20.7)
    showRoof: true,
    showSombrite: true,
    cameraTrack: [
      { at: 0.0, pos: [-29.1, 1.9, -6.9], lookAt: [-22.6, 1.52, -2.1], fov: 56 },
      { at: 0.25, pos: [-21.0, 1.8, -4.6], lookAt: [-23.4, 1.52, -1.9], fov: 56 },
      { at: 0.42, pos: [-20.7, 1.74, -1.6], lookAt: [-20.7, 1.5, 4.8], fov: 56 },
      { at: 0.58, pos: [-20.7, 1.74, 2.4], lookAt: [-19.4, 1.5, 6.2], fov: 56 },
      { at: 0.76, pos: [-21.2, 1.82, 5.4], lookAt: [-18.2, 1.48, 6.3], fov: 56 },
      { at: 1.0, pos: [-28.5, 1.92, 7.6], lookAt: [-19.0, 1.48, 5.8], fov: 56 },
    ],
    photos: [
      {
        id: 'foto-salas-unidas',
        turma: '1º A Agro • 1º B Agro',
        src: '/assets/aistudio/IMG-20261205-WA0048_ca43ac9c.jpg',
        expectedPath: '/assets/aistudio/IMG-20261205-WA0048_ca43ac9c.jpg',
        caption: 'Juntos somos mais fortes · a união que move o projeto',
        alt: 'Fotografia conjunta dos alunos e professoras das turmas 1º A Agro e 1º B Agro ao redor da maquete',
        accent: 'green',
        emptyTitle: 'Espaço reservado · Foto conjunta',
        emptyHint: 'Aguardando a foto das turmas 1º A Agro e 1º B Agro juntas',
      },
    ],
  },
  {
    id: 'casinha-pneus',
    kind: 'garden',
    orderNumber: '02',
    sceneName: 'Cena 2 — Pneus',
    stepLabel: 'PNEUS',
    headerTag: 'Sustentabilidade · 3D ao vivo',
    environmentTitle: 'HORTA DE PNEUS',
    punchline: 'CADA DETALHE IMPORTA',
    subtitle:
      'Em cada detalhe existe um pouco de nós e de tudo aquilo que construímos ao longo desse ano.',
    description:
      'Os pneus reutilizados ao lado das salas transformam espaço em vida, cuidando de cada muda com criatividade e sustentabilidade.',
    environmentImage: null,
    expectedEnvImagePath: '/assets/fotos/env-pneus-3d.jpg',
    accentColor: '#4ade80',
    accentSecondary: '#e9c46a',
    durationMs: 7600,
    photoRevealMs: 99999,
    titleAnimation: 'split-text',
    punchlineAnimation: 'rotate-in',
    subtitleAnimation: 'blur-reveal',
    descriptionAnimation: 'fade-in',
    transitionEffect: 'leaf-sweep',
    particlePreset: 'leaves',
    showRoof: true,
    showSombrite: true,
    // Deslize focado diretamente nos 7 pneus plantados (x = -28.8 .. -9.6, z = -11)
    cameraTrack: [
      { at: 0.0, pos: [-31.4, 2.35, -14.2], lookAt: [-24.5, 0.72, -11.0], fov: 50 },
      { at: 0.38, pos: [-22.8, 1.85, -13.7], lookAt: [-19.2, 0.72, -11.0], fov: 47 },
      { at: 0.75, pos: [-11.8, 1.92, -13.9], lookAt: [-14.8, 0.75, -11.0], fov: 47 },
      { at: 1.0, pos: [-9.2, 3.2, -15.4], lookAt: [-19.2, 0.78, -11.0], fov: 50 },
    ],
    photos: [],
  },
  {
    id: 'horta-principal',
    kind: 'garden',
    orderNumber: '03',
    sceneName: 'Cena 3 — Horta',
    stepLabel: 'HORTA',
    headerTag: 'Prática no campo · 3D ao vivo',
    environmentTitle: 'HORTA',
    punchline: 'PLANTANDO O FUTURO',
    subtitle:
      'Cada semente plantada carrega um pouco do nosso esforço, cuidado e dedicação.',
    carouselQuote:
      'Por trás de cada imagem existem dias de trabalho, união e momentos que fizeram tudo valer a pena.',
    description:
      'Cinco canteiros produtivos sob a tela sombrite e cercados por pneus floridos — onde o aprendizado ganha raiz todos os dias.',
    environmentImage: null,
    expectedEnvImagePath: '/assets/fotos/env-horta-3d.jpg',
    accentColor: '#facc15',
    accentSecondary: '#4ade80',
    durationMs: 18400,
    photoRevealMs: 1650,
    titleAnimation: 'zoom-out',
    punchlineAnimation: 'bounce',
    subtitleAnimation: 'stagger',
    descriptionAnimation: 'fade-in',
    transitionEffect: 'zoom-flash',
    particlePreset: 'garden-gold',
    showRoof: true,
    showSombrite: true,
    // Overflight descending gently toward the 5 raised beds & perimeter tires underneath the sombrite
    cameraTrack: [
      { at: 0.0, pos: [21.5, 13.4, 11.5], lookAt: [4.6, 0.8, -5.6], fov: 53 },
      { at: 0.46, pos: [14.6, 5.6, 5.8], lookAt: [4.6, 0.7, -5.6], fov: 50 },
      { at: 1.0, pos: [10.4, 2.05, 1.35], lookAt: [3.2, 0.55, -6.4], fov: 50 },
    ],
    photos: [
      {
        id: 'foto-horta-principal-carrossel',
        turma: 'Nossas Atividades · Horta',
        src: HORTA_UNIFIED_GALLERY[0].src,
        carousel: HORTA_UNIFIED_GALLERY,
        carouselIntervalMs: 2220,
        carouselFadeOutOnEnd: true,
        expectedPath: '/assets/fotos/horta-principal.jpg',
        caption: 'Registros reais do trabalho na Horta',
        alt: 'Carrossel de fotografias reais das atividades na Horta',
        accent: 'yellow',
      },
    ],
  },
  {
    id: 'viveiros',
    kind: 'garden',
    orderNumber: '04',
    sceneName: 'Cena 4 — Viveiros, Água e Compostagem',
    stepLabel: 'VIVEIROS',
    headerTag: 'Ciclo vivo · 3D ao vivo',
    environmentTitle: 'VIVEIROS E CUIDADO',
    punchline: 'PACIÊNCIA QUE FLORESCE',
    subtitle:
      'Aprendemos que cultivar também é ter paciência, cuidar e acreditar no que estamos construindo.',
    description:
      "Estação de compostagem, caixa d'água para irrigação e os pneus ao redor mantêm cada canteiro e muda nutridos ao longo do ano.",
    environmentImage: null,
    expectedEnvImagePath: '/assets/fotos/env-viveiros-3d.jpg',
    accentColor: '#38bdf8',
    accentSecondary: '#4ade80',
    durationMs: 7800,
    photoRevealMs: 99999,
    titleAnimation: 'zoom-in',
    punchlineAnimation: 'elastic',
    subtitleAnimation: 'blur-reveal',
    descriptionAnimation: 'slide-in',
    transitionEffect: 'soft-flash',
    particlePreset: 'garden-sky',
    showRoof: true,
    showSombrite: true,
    // Smooth glide showcasing compost station, water tower irrigation piping & perimeter tires
    cameraTrack: [
      { at: 0.0, pos: [18.6, 4.3, 9.6], lookAt: [10.8, 1.0, 3.8], fov: 52 },
      { at: 0.38, pos: [15.8, 2.35, 1.9], lookAt: [11.6, 0.72, 4.1], fov: 48 },
      { at: 0.72, pos: [14.0, 3.6, 12.8], lookAt: [6.2, 3.1, 6.6], fov: 52 },
      { at: 1.0, pos: [19.0, 7.8, 14.0], lookAt: [6.4, 1.4, -1.2], fov: 53 },
    ],
    photos: [],
  },
  {
    id: 'professores',
    kind: 'garden',
    orderNumber: '05',
    sceneName: 'Cena 5 — Homenagem aos Professores',
    stepLabel: 'PROFESSORES',
    headerTag: 'Reconhecimento · 3D ao vivo',
    environmentTitle: 'HOMENAGEM AOS PROFESSORES',
    punchline: 'GRATIDÃO A QUEM NOS ENSINOU',
    subtitle:
      'Obrigado por cada ensinamento, orientação e carinho que transformaram nossa jornada ao longo do ano.',
    description:
      'Galeria dedicada aos quatro educadores homenageados — Adriana, Eduardo, Manuela e Joyce — e a todos que acreditaram no projeto Cultivando o Futuro.',
    environmentImage: null,
    expectedEnvImagePath: '/assets/fotos/env-professores-3d.jpg',
    accentColor: '#e9c46a',
    accentSecondary: '#4ade80',
    durationMs: 10500,
    photoRevealMs: 99999,
    titleAnimation: 'fade-in',
    punchlineAnimation: 'pop',
    subtitleAnimation: 'blur-reveal',
    descriptionAnimation: 'fade-in',
    transitionEffect: 'soft-flash',
    particlePreset: 'garden-gold',
    showRoof: true,
    showSombrite: true,
    // Close-up suave passando pelos 4 quadros reais 3D no muro leste (Adriana, Eduardo, placa central, Manuela e Joyce)
    cameraTrack: [
      { at: 0.0, pos: [10.8, 2.25, 24.6], lookAt: [18.58, 1.82, 26.8], fov: 46 },
      { at: 0.35, pos: [11.8, 1.98, 29.8], lookAt: [18.58, 1.72, 29.8], fov: 48 },
      { at: 0.68, pos: [11.2, 2.08, 33.6], lookAt: [18.58, 1.85, 32.8], fov: 45 },
      { at: 1.0, pos: [7.4, 2.55, 29.8], lookAt: [18.58, 1.82, 29.8], fov: 52 },
    ],
    photos: [],
  },
];

export const FINAL_MAQUETTE_CONFIG = {
  id: 'maquete' as const,
  sceneName: 'Cena Final — A Maquete Completa',
  stepLabel: 'MAQUETE',
  /** Total choreographed camera sweep duration (scene holds gracefully at end for CTA click). */
  cameraDurationMs: 9400,
  /** Sub-captions shown unobtrusively during the pure 3D close-up -> sweep -> pullback. */
  sweepStages: [
    { at: 0.0, label: 'Close-up da Horta' },
    { at: 0.24, label: 'Percorrendo as Salas de Aula' },
    { at: 0.48, label: 'Pneus e Viveiros' },
    { at: 0.72, label: 'Revelando a Maquete Completa' },
  ],
  /** Multi-keyframe smooth sweep ending in stabilized full-maquette overview (without focusing upper garden). */
  cameraTrack: [
    { at: 0.0, pos: [11.2, 2.6, 2.5], lookAt: [4.6, 0.8, -5.4], fov: 48 },
    { at: 0.24, pos: [-3.8, 9.6, 18.2], lookAt: [-21.0, 1.5, 0.4], fov: 50 },
    { at: 0.48, pos: [-26.5, 13.5, -18.5], lookAt: [-16.0, 1.1, -6.0], fov: 52 },
    { at: 0.7, pos: [16.0, 25.5, 24.0], lookAt: [-14.0, 1.2, 0.5], fov: 53 },
    { at: 0.88, pos: [38.0, 44.5, 62.0], lookAt: [-17.5, 1.0, 2.0], fov: 52 },
    { at: 1.0, pos: [32.5, 41.5, 68.0], lookAt: [-17.5, 1.0, 2.0], fov: 50 },
  ] as CameraKeyframe[],
  impactWords: ['TUDO...', 'COMEÇA...', 'AQUI.'] as const,
  complementaryLine:
    'Este dia representa muito mais do que um projeto concluído. Representa nosso esforço, nossa união e tudo o que construímos juntos. Essa história também é nossa.',
  closingMantra: '1º A AGRO • 1º B AGRO · NOSSA ESCOLA. NOSSA HISTÓRIA.',
  ctaLabel: 'ENTRAR NO MUNDO 3D',
};

export const SCENE_SEQUENCE: PresentationSceneId[] = [
  'intro',
  'salas',
  'casinha-pneus',
  'horta-principal',
  'viveiros',
  'professores',
  'maquete',
];
