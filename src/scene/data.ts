export interface PlantSpec {
  n: string;
  dias: number;
  agua: string;
  cur: string;
  cor: number;
  fruto?: number;
}

export interface TourStop {
  n: string;
  t: [number, number, number];
  dd: number;
  th: number;
  ph: number;
  q: string;
  o: string[];
  a: number;
  e: string;
}

export interface ShowcaseSpace {
  id: string;
  title: string;
  areaLabel: string;
  description: string;
  highlights: string[];
  camera: {
    t: [number, number, number];
    dd: number;
    th: number;
    ph: number;
  };
  walkSpawn: [number, number];
}

export interface PoiSpec {
  name: string;
  x: number;
  z: number;
  radius: number;
}

export type CameraPresetKey = 'a' | 'e' | 't';
export type DoorGroup = 'rua' | 'azul' | 'esc';
export type NavMode = 'o' | 'e';
export type RoleMode = 'apresentador' | 'aluno';
export type AvatarGender = 'masculino' | 'feminino';
export type AvatarPose = 'none' | 'thumbsup' | 'wave' | 'jump' | 'cheer' | 'clap' | 'kick' | 'sit' | 'save';
export type AppPhase = 'start' | 'tour' | 'gate' | 'play';
export type FootballTeam = 'verde' | 'amarelo';
export type FootballPosition = 'goleiro' | 'zagueiro' | 'meia' | 'atacante';
export type KickType = 'fraco' | 'forte' | 'cavadinha';
export type SkyPreset = 'dia' | 'por-do-sol' | 'noite' | 'chuva';
export type MissionId = 'horta' | 'arte' | 'futebol' | 'escola';
export type QualityMode = 'auto' | 'leve' | 'alto';
export type GoalCelebrationType = 'supremo' | 'normal' | 'equipe' | 'contra';
export type SaveCelebrationType = 'defesaca' | 'milagre';
export type AdminTestId =
  | 'goal_supremo_3d'
  | 'goal_overlay_supremo'
  | 'goal_overlay_normal'
  | 'goal_overlay_equipe'
  | 'goal_overlay_contra'
  | 'setup_sure_goal_zone'
  | 'save_milagre'
  | 'save_defesaca'
  | 'setup_gk_save_live'
  | 'spawn_ball_shot'
  | 'pose_save'
  | 'pose_kick'
  | 'pose_cheer'
  | 'pose_jump'
  | 'pose_clap'
  | 'pose_wave'
  | 'pose_thumbsup'
  | 'pose_sit'
  | 'cutscene_tour'
  | 'cutscene_gate'
  | 'fx_sparks'
  | 'fx_shockwave'
  | 'fx_water'
  | 'fx_bell'
  | 'fx_whistle'
  | 'fx_all_sfx'
  | 'tp_nicho_corredor'
  | 'tp_fundos_salas'
  | 'tp_coordenacao'
  | 'tp_professores'
  | 'add_points_50'
  | 'collect_all_seeds'
  | 'grant_spray';

export type RoomMusicSource = 'youtube' | 'audio';

export interface RoomMusicState {
  id: string;
  source: RoomMusicSource;
  title: string;
  subtitle: string;
  mediaId?: string;
  audioUrl?: string;
  artworkUrl?: string;
  setBy: string;
  setAt: number;
}

export interface AdminWorldState {
  skyPreset: SkyPreset;
  rain: boolean;
  frozen: boolean;
  ballGravity: 'normal' | 'lua' | 'turbo';
  chalkboardText: string;
  announcement: string;
  announcementAt: number;
  roomMusic?: RoomMusicState | null;
}

export interface ExhibitionProject {
  id: string;
  room: string;
  title: string;
  authors: string;
  summary: string;
  details: string[];
  accentColor: string;
}

export interface MissionSpec {
  id: MissionId;
  title: string;
  description: string;
  reward: number;
}

export interface MultiplayerPlayer {
  id: string;
  name: string;
  color: string;
  skinColor?: string;
  gender: AvatarGender;
  role: RoleMode;
  isAdmin?: boolean;
  active: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  score: number;
  goals: number;
  stampsCount: number;
  pose: AvatarPose;
  poseAt: number;
  emote: string;
  emoteAt: number;
  team?: FootballTeam;
  footballPosition?: FootballPosition;
  invisible?: boolean;
}

export interface FootballScores {
  quadra: [number, number];
  mini: [number, number];
}

export interface ChatMessage {
  id: string;
  playerId: string;
  author: string;
  color: string;
  text: string;
  ts: number;
}

export interface SprayStroke {
  id: string;
  x: number;
  y: number;
  z: number;
  px?: number;
  py?: number;
  pz?: number;
  nx: number;
  ny: number;
  nz: number;
  color: string;
  size: number;
}

export const SPRAY_COLORS = [
  { hex: '#ef4444', label: 'Vermelho' },
  { hex: '#3b82f6', label: 'Azul' },
  { hex: '#facc15', label: 'Amarelo' },
  { hex: '#22c55e', label: 'Verde' },
  { hex: '#a855f7', label: 'Roxo' },
  { hex: '#f97316', label: 'Laranja' },
  { hex: '#ffffff', label: 'Branco' },
  { hex: '#111827', label: 'Preto' },
];

export const AVATAR_COLORS = [
  '#181a1f',
  '#f4efe4',
  '#2d6a4f',
  '#3f7a2a',
  '#2f6fa8',
  '#38bdf8',
  '#d4a017',
  '#e07a1f',
  '#c0392b',
  '#7c3aed',
  '#db2777',
];

export interface SkinToneOption {
  hex: string;
  label: string;
}

export const DEFAULT_SKIN_COLOR = '#edb88d';

export const AVATAR_SKIN_TONES: SkinToneOption[] = [
  { hex: '#f7dac3', label: 'Claro' },
  { hex: '#edb88d', label: 'Pêssego' },
  { hex: '#d89b6a', label: 'Dourado' },
  { hex: '#b67848', label: 'Bronzeado' },
  { hex: '#8b5630', label: 'Castanho' },
  { hex: '#5c361e', label: 'Escuro' },
];

export const QUICK_GESTURES: { pose: AvatarPose; label: string; bubble: string }[] = [
  { pose: 'thumbsup', label: 'Joinha', bubble: 'Joinha!' },
  { pose: 'wave', label: 'Acenar', bubble: 'Olá!' },
  { pose: 'clap', label: 'Palmas', bubble: 'Muito bom!' },
  { pose: 'cheer', label: 'Comemorar', bubble: 'Boa!' },
  { pose: 'jump', label: 'Pular', bubble: 'Eba!' },
  { pose: 'kick', label: 'Chutar', bubble: 'Gol!' },
];

export const FOOTBALL_POSITIONS: {
  id: FootballPosition;
  label: string;
  description: string;
}[] = [
  { id: 'goleiro', label: 'Goleiro', description: 'Defende o gol com alcance maior e saída rápida.' },
  { id: 'zagueiro', label: 'Zagueiro', description: 'Protege a defesa com desarme e passe longo.' },
  { id: 'meia', label: 'Meia', description: 'Distribui jogadas e conduz a bola no meio de campo.' },
  { id: 'atacante', label: 'Atacante', description: 'Chute mais forte e foco em marcar gols.' },
];

/**
 * Localização central dedicada do Espaço PROERD (no pátio escolar, com fácil acesso
 * a partir da entrada das salas, da horta principal e do portão).
 */
export const PROERD_AREA_POS = { x: -10.5, z: 21.5 } as const;

export function parseYouTubeUrl(raw: string): { videoId: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProto);
    const host = parsed.hostname.toLowerCase();
    let candidate = '';
    if (host === 'youtu.be') {
      candidate = parsed.pathname.split('/').filter(Boolean)[0] || '';
    } else if (
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'www.youtube-nocookie.com'
    ) {
      if (parsed.pathname === '/watch') {
        candidate = parsed.searchParams.get('v') || '';
      } else {
        const m = /^\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})(?:\/|$)/.exec(parsed.pathname);
        if (m) candidate = m[1];
      }
    } else {
      return null;
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? { videoId: candidate } : null;
  } catch {
    return null;
  }
}

/** Legacy 30-second preview audio URLs are disabled by CULTIVANDO FM full-length policy. */
export function isTrustedPreviewAudioUrl(_raw: string): boolean {
  return false;
}

export function isTrustedArtworkUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:') return false;
    return u.hostname === 'i.ytimg.com';
  } catch {
    return false;
  }
}

export const PROERD_STEPS: { letter: string; title: string; detail: string }[] = [
  {
    letter: 'D',
    title: 'Definir',
    detail: 'Identifique qual é o problema, o risco ou a pressão que você está enfrentando.',
  },
  {
    letter: 'A',
    title: 'Analisar',
    detail: 'Pense nas opções possíveis e nas consequências para sua saúde, família e futuro.',
  },
  {
    letter: 'A',
    title: 'Atuar',
    detail: 'Escolha a atitude segura e firme: diga NÃO com confiança e afaste-se do risco.',
  },
  {
    letter: 'A',
    title: 'Avaliar',
    detail: 'Reflita sobre sua decisão e valorize o bem que ela trouxe para você e seus amigos.',
  },
];

export interface ProerdTheme {
  id: string;
  title: string;
  message: string;
}

export const PROERD_THEMES: ProerdTheme[] = [
  {
    id: 'prevencao',
    title: 'Prevenção às drogas',
    message:
      'Cigarro eletrônico (vape), álcool e outras drogas prejudicam a memória, o pulmão, o sono e o desempenho nos estudos e nos esportes. Cuidar do seu corpo é investir no seu futuro.',
  },
  {
    id: 'escolhas',
    title: 'Escolhas responsáveis',
    message:
      'Antes de agir, pare por alguns segundos e pense nas consequências. Uma decisão consciente hoje protege seus planos, sua saúde e sua tranquilidade amanhã.',
  },
  {
    id: 'pressao',
    title: 'Pressão de grupo',
    message:
      'Dizer "não, obrigado" com calma e firmeza é sinal de maturidade, nunca de fraqueza. Se insistirem, mude de assunto, saia de perto e procure alguém de confiança.',
  },
  {
    id: 'respeito',
    title: 'Respeito e cidadania',
    message:
      'A escola fica melhor quando todos cuidam do espaço coletivo, ouvem com empatia e resolvem conflitos com diálogo, sem bullying ou violência.',
  },
  {
    id: 'amizades',
    title: 'Amizades saudáveis',
    message:
      'Amigos de verdade apoiam seus sonhos, respeitam seus limites e celebram suas conquistas sem colocar você em situações de risco.',
  },
  {
    id: 'convivencia',
    title: 'Responsabilidade social',
    message:
      'Participar da horta, dos esportes, da arte e das atividades da turma fortalece a convivência, gera energia positiva e constrói uma comunidade mais unida.',
  },
];

export const PROERD_TIPS: string[] = [
  'Dizer "não, obrigado" com calma e segurança é sinal de coragem, nunca de fraqueza.',
  'Cigarro eletrônico (vape), álcool e drogas prejudicam o cérebro, o pulmão e o fôlego nos esportes.',
  'Amigos de verdade respeitam seus limites e nunca pressionam você a correr riscos.',
  'Esporte, cuidado com a horta e arte no muro transformam energia em bem-estar e aprendizado.',
  'Se alguém insistir em oferecer algo suspeito, afaste-se e converse com um adulto de confiança.',
  'Respeito, diálogo e empatia tornam a escola um lugar mais seguro e acolhedor para todos.',
  'Sua maior conquista é manter a mente livre para estudar, criar e realizar seus sonhos.',
];

export const MISSIONS_LIST: MissionSpec[] = [
  {
    id: 'horta',
    title: 'Guardião da Horta',
    description: 'Regue um canteiro ou deposite matéria orgânica na composteira.',
    reward: 15,
  },
  {
    id: 'arte',
    title: 'Artista do Muro',
    description: 'Encontre uma lata de spray nas salas e pinte um muro da escola.',
    reward: 15,
  },
  {
    id: 'futebol',
    title: 'Artilheiro da Quadra',
    description: 'Chute a bola e marque um gol na quadra coberta ou mini quadra.',
    reward: 20,
  },
  {
    id: 'escola',
    title: 'Explorador Curioso',
    description: 'Veja um trabalho dos alunos na Sala 1/2 ou adote um pneu da horta.',
    reward: 15,
  },
];

export const EXHIBITION_IMAGE_CLEARED = '__cleared__';

/**
 * Default real photographs pre-framed inside Sala 1 (1º B Agro) and Sala 2 (1º A Agro).
 */
export const DEFAULT_EXHIBITION_IMAGES: Record<string, string> = {
  'proj-pneus': '/assets/aistudio/IMG-20261205-WA0069_00bd6deb.jpg',
  'proj-compostagem': '/assets/aistudio/IMG-20261205-WA0068_c77a140b.jpg',
  'proj-sala1-3': '/assets/aistudio/IMG-20261205-WA0077_553072df.jpg',
  'proj-sala1-4': '/assets/aistudio/IMG-20261205-WA0083_f83b6766.jpg',
  'proj-irrigacao': '/assets/aistudio/IMG-20261205-WA0048_ca43ac9c.jpg',
};

export function resolveExhibitionImage(
  id: string,
  overrides?: Record<string, string>
): string {
  const val = overrides?.[id];
  if (val === EXHIBITION_IMAGE_CLEARED) return '';
  if (typeof val === 'string' && val.length > 0) return val;
  return DEFAULT_EXHIBITION_IMAGES[id] ?? '';
}

export const EXHIBITION_PROJECTS: ExhibitionProject[] = [
  {
    id: 'proj-pneus',
    room: 'Sala 1 · 1º B Agro',
    title: 'Plantio das Mudas na Horta',
    authors: 'Turma 1º B Agro',
    summary:
      'Alunos do 1º B Agro plantando mudinhas de alface no canteiro e regando os pneus reutilizados da horta escolar.',
    details: [
      'Trabalho coletivo de transplante das mudas com espaçamento adequado.',
      'Rega cuidadosa nos canteiros em pneus logo após o plantio.',
      'Integração prática entre teoria em sala e manejo sustentável no campo.',
    ],
    accentColor: '#3f7a2a',
  },
  {
    id: 'proj-compostagem',
    room: 'Sala 1 · 1º B Agro',
    title: 'Equipe e Ferramentas na Horta',
    authors: 'Turma 1º B Agro',
    summary:
      'Estudantes do 1º B Agro reunidos com ferramentas e carrinho de mão durante a preparação e limpeza dos canteiros.',
    details: [
      'Preparação do solo, capina e organização dos caminhos da horta.',
      'Transporte de folhas secas e adubo orgânico com o carrinho de mão.',
      'Parceria e responsabilidade compartilhada no cuidado diário do espaço.',
    ],
    accentColor: '#8a5a2b',
  },
  {
    id: 'proj-sala1-3',
    room: 'Sala 1 · 1º B Agro',
    title: 'Colheita em Equipe na Horta',
    authors: 'Turma 1º B Agro',
    summary:
      'Professora e estudante do 1º B Agro reunidos na horta sob a tela sombrite com a bacia de colheita, enquanto a turma cuida dos canteiros.',
    details: [
      'Acompanhamento próximo da professora durante a colheita das hortaliças.',
      'Trabalho coletivo nos canteiros protegidos por sombrite.',
      'Valorização do esforço diário desde o plantio até a colheita.',
    ],
    accentColor: '#2d6a4f',
  },
  {
    id: 'proj-sala1-4',
    room: 'Sala 1 · 1º B Agro',
    title: 'Colheita de Couve Fresca',
    authors: 'Turma 1º B Agro',
    summary:
      'Estudante do 1º B Agro exibindo folhas frescas de couve recém-colhidas diretamente dos canteiros da horta escolar.',
    details: [
      'Alimentos saudáveis cultivados sem agrotóxicos pelos próprios alunos.',
      'Canteiros integrados aos pneus reutilizados ao redor da horta.',
      'Resultado prático do cuidado constante com o solo e a irrigação.',
    ],
    accentColor: '#3f7a2a',
  },
  {
    id: 'proj-irrigacao',
    room: 'Sala 2 · 1º A Agro',
    title: 'União das Turmas e Maquete do Projeto',
    authors: 'Turmas 1º A Agro e 1º B Agro',
    summary:
      'Estudantes e professoras reunidos em sala ao redor da maquete física do projeto Cultivando o Futuro, celebrando o trabalho conjunto.',
    details: [
      'Parceria entre as turmas 1º A Agro e 1º B Agro no planejamento e execução.',
      'Construção da maquete representando a horta, a caixa d\'água e a escola.',
      'União, criatividade e dedicação compartilhadas em cada etapa.',
    ],
    accentColor: '#2f6fa8',
  },
];

export interface GoldenSeedSpec {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
}

export const GOLDEN_SEEDS: GoldenSeedSpec[] = [
  { id: 'seed-bike', label: 'Bicicletário da Entrada', x: 8.4, y: 0.72, z: 50.0 },
  { id: 'seed-pneus', label: 'Horta de Pneus', x: -16.8, y: 0.72, z: -13.5 },
  { id: 'seed-sombrite', label: 'Horta Sombrite', x: -45.7, y: 0.72, z: -34.0 },
  { id: 'seed-quadra', label: 'Beira da Quadra', x: -5.0, y: 0.72, z: -20.8 },
  { id: 'seed-corredor', label: 'Bicicletário do Pátio', x: -26.0, y: 0.72, z: 44.5 },
  { id: 'seed-horta', label: 'Canteiros da Horta', x: 11.5, y: 0.72, z: -6.5 },
];

export interface CompostSortItem {
  id: string;
  label: string;
  organic: boolean;
  reason: string;
}

export const COMPOST_SORT_ITEMS: CompostSortItem[] = [
  { id: 'banana', label: 'Casca de banana', organic: true, reason: 'Decompõe rápido e nutre o adubo.' },
  { id: 'folhas', label: 'Folhas secas do pátio', organic: true, reason: 'Equilibra a umidade na composteira.' },
  { id: 'garrafa', label: 'Garrafa plástica PET', organic: false, reason: 'Vai para a coleta seletiva reciclável.' },
  { id: 'borra', label: 'Borra de café', organic: true, reason: 'Rica em nitrogênio para as plantas.' },
  { id: 'sacola', label: 'Embalagem metalizada', organic: false, reason: 'Não se decompõe na composteira.' },
];

export const PLANTS: PlantSpec[] = [
  {
    n: 'Alface',
    dias: 45,
    agua: '1 vez ao dia, de manhã',
    cur: 'É feita de mais de 90% de água.',
    cor: 0x7cb342,
  },
  {
    n: 'Tomate cereja',
    dias: 70,
    agua: 'Dia sim, dia não',
    cur: 'Botanicamente é uma fruta.',
    cor: 0x43a047,
    fruto: 0xe53935,
  },
  {
    n: 'Cebolinha',
    dias: 60,
    agua: '3 vezes por semana',
    cur: 'Rebrota depois de cortada.',
    cor: 0x2e7d32,
  },
  {
    n: 'Cenoura',
    dias: 90,
    agua: 'Manter a terra úmida',
    cur: 'A parte que comemos é a raiz.',
    cor: 0x66bb6a,
    fruto: 0xf9a825,
  },
  {
    n: 'Manjericão',
    dias: 50,
    agua: 'Sem encharcar',
    cur: 'O cheiro afasta alguns insetos.',
    cor: 0x388e3c,
  },
  {
    n: 'Rabanete',
    dias: 30,
    agua: 'Regar todos os dias',
    cur: 'Um dos mais rápidos para colher.',
    cor: 0x558b2f,
    fruto: 0xd81b60,
  },
  {
    n: 'Couve',
    dias: 75,
    agua: 'Evitar o sol forte da tarde',
    cur: 'Rica em ferro e vitaminas.',
    cor: 0x1b5e20,
  },
];

export const SHOWCASE_SPACES: ShowcaseSpace[] = [
  {
    id: 'horta-principal',
    title: 'Horta & Composteira',
    areaLabel: '5 Canteiros + Compostagem',
    description:
      'Espaço central de cultivo com alface, couve, cebolinha, tomate, ervas e estação de compostagem escolar que transforma folhas em adubo.',
    highlights: [
      'Canteiros elevados com cobertura de palha',
      'Estação de compostagem interativa ao lado dos canteiros',
      "Irrigação conectada à caixa d'água",
    ],
    camera: { t: [4.6, 0.5, -5.6], dd: 22, th: 0.55, ph: 0.95 },
    walkSpawn: [5.5, 2.2],
  },
  {
    id: 'horta-pneus',
    title: 'Horta de Pneus Reciclados',
    areaLabel: '7 Canteiros Adotáveis',
    description:
      'Pneus reutilizados junto às janelas das salas onde cada turma adota uma espécie, acompanha o desenvolvimento das hortaliças e calcula o volume de terra.',
    highlights: [
      'Reaproveitamento sustentável de pneus',
      '7 espécies diferentes para estudo',
      'Adoção identificada por aluno ou turma',
    ],
    camera: { t: [-19.2, 0.5, -11], dd: 16, th: 0.3, ph: 1.05 },
    walkSpawn: [-19.2, -13.5],
  },
  {
    id: 'torre-agua',
    title: "Caixa d'Água e Irrigação",
    areaLabel: 'Abastecimento da Horta',
    description:
      'Reservatório central responsável pela distribuição de água para os canteiros e torneiras externas, permitindo o manejo consciente da rega pelos alunos.',
    highlights: [
      'Ponto de água dedicado aos canteiros',
      'Ensino sobre economia hídrica e horários de rega',
      'Tubulação visível até os canteiros',
    ],
    camera: { t: [6, 4.5, 7], dd: 24, th: 2.35, ph: 1.05 },
    walkSpawn: [9.5, 7],
  },
  {
    id: 'salas-aula',
    title: 'Salas Principais & Exposição',
    areaLabel: 'Salas 1 e 2 Ampliadas',
    description:
      'Salas principais ampliadas com carteiras, lousa interativa, latas de spray e painéis de projetos científicos dos alunos.',
    highlights: [
      'Salas ampliadas com exposição dos trabalhos da escola',
      'Lousa interativa e latas de tinta spray escondidas',
      'Telhado removível na maquete para visualização interna',
    ],
    camera: { t: [-22.5, 1.5, 0.4], dd: 28, th: 0.8, ph: 0.85 },
    walkSpawn: [-20.7, 12.5],
  },
  {
    id: 'horta-sombrite',
    title: 'Horta Fechada com Sombrite',
    areaLabel: 'Cultivo Protegido',
    description:
      'Estufa aberta lateralmente com tela sombrite que protege hortaliças sensíveis contra excesso de radiação solar e ventos fortes.',
    highlights: [
      'Tela sombrite em volta e no teto',
      'Cultivo protegido de alface e couve',
      'Portão azul de acesso nos fundos',
    ],
    camera: { t: [-45.7, 1, -38.5], dd: 20, th: 0.65, ph: 1.0 },
    walkSpawn: [-45.7, -28],
  },
  {
    id: 'quadras',
    title: 'Quadras Esportivas',
    areaLabel: 'Quadra Coberta e Mini Quadra',
    description:
      'Espaços de convivência e esporte integrados à área verde da escola, com cobertura metálica para atividades e partidas entre alunos.',
    highlights: [
      'Quadra poliesportiva coberta e mini quadra',
      'Bolas com física realista e detecção automática de gol',
      'Cerca viva com trepadeira na divisa',
    ],
    camera: { t: [-12, 1.5, -32], dd: 46, th: 0.45, ph: 0.95 },
    walkSpawn: [-25, -24],
  },
  {
    id: 'acesso-bikes',
    title: 'Entrada, Bicicletário e Pódio',
    areaLabel: 'Pátio Principal e Ranking no Muro',
    description:
      'Portão principal perto do bicicletário com telhadinho triangular e o Pódio de Honra no muro mostrando os 3 melhores colocados da sala ao vivo.',
    highlights: [
      'Pódio físico 3D (1º, 2º e 3º lugar) visível no muro do pátio',
      'Três áreas de bicicletário e corredor coberto',
      'Sino escolar e placa de entrada da escola',
    ],
    camera: { t: [14.5, 1.4, 52.5], dd: 20, th: -0.95, ph: 1.05 },
    walkSpawn: [14.2, 57.5],
  },
  {
    id: 'espaco-proerd',
    title: 'Espaço PROERD · Conscientização',
    areaLabel: 'Pátio Central · Leão Daren',
    description:
      'Área educativa dedicada à prevenção às drogas, escolhas responsáveis, resistência à pressão de grupo, respeito, amizades saudáveis e cidadania.',
    highlights: [
      'Encontro com o Leão Daren e o modelo D.A.A.A. de decisão',
      'Painéis informativos sobre convivência e escolhas seguras',
      'Banco de convivência e jardim no coração do pátio escolar',
    ],
    camera: { t: [-10.5, 1.3, 21.5], dd: 12.5, th: 0.58, ph: 1.08 },
    walkSpawn: [-8.2, 25.0],
  },
  {
    id: 'coordenacao',
    title: 'Coordenação e Nicho do Corredor',
    areaLabel: 'Entrada Oeste · Portas Azuis e Corredor',
    description:
      'Mini coordenação à esquerda das portas azuis e, no fim oeste do corredor principal, a parede vermelha recuada com duas portas trancadas e salas amplas ao fundo.',
    highlights: [
      'Coordenação equipada com balcão à esquerda das portas azuis',
      'Parede vermelha recuada no corredor ao lado da Coordenação',
      'Duas portas trancadas dando acesso às salas dos fundos',
    ],
    camera: { t: [-52.0, 1.4, 2.2], dd: 18, th: -0.95, ph: 1.05 },
    walkSpawn: [-46.4, 1.2],
  },
  {
    id: 'galeria-professores',
    title: 'Homenagem aos Professores',
    areaLabel: 'Muro Leste · Galeria e Reconhecimento',
    description:
      'Espaço dedicado à homenagem especial aos nossos educadores — Adriana, Eduardo, Manuela e Joyce — com 4 retratos reais e placa de gratidão das turmas.',
    highlights: [
      'Molduras 3D com fotografias reais e homenagens aos professores',
      'Placa central de gratidão ao lado da circulação principal do pátio',
      'Integrado ao Pódio 3D e à classificação geral dos participantes',
    ],
    camera: { t: [18.2, 1.85, 29.8], dd: 10.8, th: -1.57, ph: 1.42 },
    walkSpawn: [11.4, 29.8],
  },
];

export const TOUR_STOPS: TourStop[] = [
  {
    n: 'Horta de pneus',
    t: [-19, 0, -10],
    dd: 16,
    th: 0.35,
    ph: 1.05,
    q: 'Por que usar pneus velhos para plantar?',
    o: [
      'Reaproveita material e evita lixo',
      'Pneus são comestíveis',
      'Deixam o chão mais quente',
    ],
    a: 0,
    e: 'Reutilizar pneus reduz lixo e cria canteiros baratos. É preciso furar o fundo para a água escorrer.',
  },
  {
    n: 'Trepadeira com espinhos',
    t: [-30, 1, -16],
    dd: 14,
    th: 0.9,
    ph: 1.2,
    q: 'Para que serve a trepadeira nas grades?',
    o: [
      'Dar sombra e reduzir a visão da quadra',
      'Atrair carros',
      'Fazer barulho',
    ],
    a: 0,
    e: 'A cerca viva fecha a visão, protege e ainda ajuda o ambiente.',
  },
  {
    n: 'Quadra coberta',
    t: [-6, 0, -32],
    dd: 36,
    th: 0.2,
    ph: 1,
    q: 'O que o telhado da quadra faz?',
    o: [
      'Protege do sol e da chuva',
      'Faz a bola quicar mais',
      'Produz energia sozinho',
    ],
    a: 0,
    e: 'O telhado de metal em duas águas escoa a chuva e dá sombra.',
  },
  {
    n: "Caixa d'água",
    t: [6, 5, 7],
    dd: 26,
    th: 2.4,
    ph: 1.1,
    q: 'Qual o melhor horário para regar?',
    o: [
      'De manhã cedo ou no fim da tarde',
      'Ao meio-dia, com sol forte',
      'Tanto faz',
    ],
    a: 0,
    e: 'Com sol forte a água evapora antes de a planta usar.',
  },
  {
    n: 'Escola',
    t: [-27, 0, 0],
    dd: 38,
    th: 0.6,
    ph: 0.9,
    q: 'Do que as plantas precisam para crescer?',
    o: ['Luz, água e nutrientes', 'Só de música', 'Só de plástico'],
    a: 0,
    e: 'Sem luz, água e nutrientes a planta não faz fotossíntese.',
  },
];

export const POIS: PoiSpec[] = [
  { name: 'Horta de pneus', x: -19, z: -11, radius: 8 },
  { name: 'Horta', x: 4.6, z: -6, radius: 9 },
  { name: 'Quadra coberta', x: -6, z: -32, radius: 12 },
  { name: 'Mini quadra', x: -36.5, z: -33, radius: 7 },
  { name: 'Horta com sombrite', x: -45.7, z: -38.5, radius: 6 },
  { name: "Caixa d'água", x: 6, z: 7, radius: 5 },
  { name: 'Escola', x: -24, z: 0, radius: 13 },
  { name: 'Espaço PROERD', x: -10.5, z: 21.5, radius: 6 },
  { name: 'Portão da rua', x: 16, z: 57.5, radius: 6 },
  { name: 'Bicicletário', x: -26, z: 44, radius: 8 },
];

export const CAMERA_PRESETS: Record<CameraPresetKey, [number, number, number]> = {
  a: [0.6, 0.95, 105],
  e: [-1.15, 1.08, 22],
  t: [0, 0.05, 125],
};

export const DOOR_LABELS: Record<
  DoorGroup,
  { name: string; openLabel: string; closedLabel: string }
> = {
  rua: { name: 'Portão da rua', openLabel: 'aberto', closedLabel: 'fechado' },
  azul: { name: 'Portão azul', openLabel: 'aberto', closedLabel: 'fechado' },
  esc: { name: 'Portas da escola', openLabel: 'abertas', closedLabel: 'fechadas' },
};

// Coordenadas reais do Espaço de Reconhecimento ao longo do muro leste (x = 19)
export const RECOGNITION_AREA_POS = {
  podium: { x: 18.25, z: 44.5 },
  rankingBoard: { x: 18.42, z: 39.2 },
  teacherGallery: { x: 17.6, z: 29.8 },
} as const;

export interface GpsTargetSpec {
  id: string;
  label: string;
  shortLabel: string;
  area: string;
  x: number;
  z: number;
  arriveRadius: number;
  accent: string;
}

export interface IntroMissionStep extends GpsTargetSpec {
  stepNumber: number;
  purpose: string;
  travelHint: string;
  arriveHint: string;
  visitReward: number;
  activityReward: number;
  question: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  explanation: string;
}

export const GPS_INTRO_OPENING_MESSAGE =
  'Vamos conhecer os espaços onde tudo acontece! Siga as setinhas no chão até sua primeira parada.';

export const GPS_INTRO_COMPLETE_MESSAGE =
  'Você já conhece os principais espaços do nosso projeto! Agora o mundo está aberto para você explorar.';

export const INTRO_TOUR_STEPS: IntroMissionStep[] = [
  {
    id: 'sala-1',
    stepNumber: 1,
    label: 'Sala 1 · 1º B Agro',
    shortLabel: 'Sala 1',
    area: 'Bloco das Salas',
    x: -23.5,
    z: -5.2,
    arriveRadius: 5.4,
    accent: '#86efac',
    purpose:
      'Espaço de aprendizagem e exposição dos trabalhos da turma 1º B Agro, com quadros de fotos reais e lousa interativa.',
    travelHint: 'Entre pela porta azul da escola e siga as setinhas no chão até a Sala 1 (1º B Agro).',
    arriveHint: 'Você chegou à Sala 1! Explore os quadros na parede ou responda à atividade rápida.',
    visitReward: 5,
    activityReward: 5,
    question: 'Qual é o papel dos painéis de fotos e da lousa nesta sala?',
    options: [
      'Registrar e apresentar à comunidade os trabalhos reais da turma',
      'Substituir o cuidado prático com o solo na horta',
      'Guardar ferramentas pesadas de construção',
    ],
    correctIndex: 0,
    explanation:
      'A sala une teoria e prática: os quadros mostram o trabalho real realizado pelos alunos e aproximam famílias e visitantes do projeto.',
  },
  {
    id: 'sala-2',
    stepNumber: 2,
    label: 'Sala 2 · 1º A Agro',
    shortLabel: 'Sala 2',
    area: 'Bloco das Salas',
    x: -23.5,
    z: 6.3,
    arriveRadius: 5.4,
    accent: '#7dd3fc',
    purpose:
      'Sala dedicada ao planejamento e às atividades da turma 1º A Agro, trabalhando em união com o 1º B Agro no projeto.',
    travelHint: 'Atravesse o corredor interno até a Sala 2 (1º A Agro).',
    arriveHint: 'Você chegou à Sala 2! Observe o espaço e complete a pergunta rápida.',
    visitReward: 5,
    activityReward: 5,
    question: 'Por que a união entre o 1º A Agro e o 1º B Agro fortalece o projeto?',
    options: [
      'Permite dividir tarefas, trocar aprendizados e cuidar melhor dos espaços',
      'Evita que os estudantes precisem planejar o plantio',
      'Serve apenas para deixar as salas fechadas',
    ],
    correctIndex: 0,
    explanation:
      'Quando as duas turmas trabalham juntas, o planejamento, o plantio e a manutenção da horta avançam com mais responsabilidade e cuidado.',
  },
  {
    id: 'horta-principal',
    stepNumber: 3,
    label: 'Horta',
    shortLabel: 'Horta',
    area: 'Área de Cultivo',
    x: 4.6,
    z: -6.2,
    arriveRadius: 7.4,
    accent: '#4ade80',
    purpose:
      'Canteiros de cultivo onde os estudantes preparam o solo, plantam mudas, regam e acompanham o desenvolvimento das hortaliças.',
    travelHint: 'Saia para o pátio externo e siga as setinhas no chão até a Horta.',
    arriveHint: 'Chegou à Horta! Aperte E para regar os canteiros ou conclua a pergunta.',
    visitReward: 5,
    activityReward: 5,
    question: 'Qual é o melhor horário para regar as hortaliças na horta?',
    options: [
      'Ao meio-dia, com o sol mais forte',
      'De manhã cedo ou no fim da tarde',
      'Somente quando as folhas já estiverem secas',
    ],
    correctIndex: 1,
    explanation:
      'Regar de manhã cedo ou no fim da tarde reduz a evaporação e ajuda a planta a aproveitar melhor a água.',
  },
  {
    id: 'viveiros',
    stepNumber: 4,
    label: 'Viveiros, Água e Compostagem',
    shortLabel: 'Viveiros',
    area: 'Sustentabilidade e Apoio',
    x: 9.8,
    z: 5.4,
    arriveRadius: 6.4,
    accent: '#e9c46a',
    purpose:
      "Área de apoio sustentável com a caixa d'água para irrigação e a composteira que transforma restos orgânicos em adubo.",
    travelHint: "Siga as setinhas no chão ao lado da horta até a caixa d'água e a composteira.",
    arriveHint: "Última parada! Interaja com a composteira ou caixa d'água e finalize a atividade.",
    visitReward: 5,
    activityReward: 5,
    question: 'O que a composteira escolar produz a partir de restos orgânicos?',
    options: [
      'Adubo rico em nutrientes para fortalecer o solo',
      'Plástico reciclado para embalagens',
      'Água salgada para limpeza',
    ],
    correctIndex: 0,
    explanation:
      'A compostagem reaproveita folhas secas e restos vegetais, devolvendo nutrientes ao solo e reduzindo o desperdício.',
  },
];

export const GPS_WAYPOINTS: GpsTargetSpec[] = [
  ...INTRO_TOUR_STEPS.map(({ id, label, shortLabel, area, x, z, arriveRadius, accent }) => ({
    id,
    label,
    shortLabel,
    area,
    x,
    z,
    arriveRadius,
    accent,
  })),
  {
    id: 'horta-pneus',
    label: 'Horta de Pneus',
    shortLabel: 'Pneus',
    area: 'Reaproveitamento',
    x: -19,
    z: -11,
    arriveRadius: 6.2,
    accent: '#86efac',
  },
  {
    id: 'horta-sombrite',
    label: 'Horta com Sombrite',
    shortLabel: 'Sombrite',
    area: 'Cultivo Protegido',
    x: -45.7,
    z: -38.5,
    arriveRadius: 6.0,
    accent: '#4ade80',
  },
  {
    id: 'espaco-proerd',
    label: 'Espaço PROERD · Leão Daren',
    shortLabel: 'PROERD',
    area: 'Pátio Central',
    x: PROERD_AREA_POS.x,
    z: PROERD_AREA_POS.z,
    arriveRadius: 5.2,
    accent: '#facc15',
  },
  {
    id: 'quadra-coberta',
    label: 'Quadra Coberta',
    shortLabel: 'Quadra',
    area: 'Esporte e Lazer',
    x: -6,
    z: -32,
    arriveRadius: 8.5,
    accent: '#7dd3fc',
  },
  {
    id: 'podio-ranking',
    label: 'Pódio e Classificação Geral',
    shortLabel: 'Pódio',
    area: 'Muro Leste',
    x: 16.4,
    z: 41.8,
    arriveRadius: 5.5,
    accent: '#e9c46a',
  },
  {
    id: 'galeria-professores',
    label: 'Homenagem aos Professores',
    shortLabel: 'Professores',
    area: 'Muro Leste',
    x: 15.2,
    z: 29.8,
    arriveRadius: 5.5,
    accent: '#f5d0a9',
  },
];

// Homenagem oficial aos professores com fotografias reais.
// Posições: 0 e 1 = lado esquerdo da placa central; 2 e 3 = lado direito.
export interface TeacherTributeSpec {
  id: string;
  slotIndex: 0 | 1 | 2 | 3;
  name: string;
  role?: string;
  photoUrl: string;
  /** Vertical cover-crop anchor in [0, 1] for 3D portrait frames (default 0.12 = top-anchored). */
  photoCropY?: number;
  /** Tailwind object-position utility class matching photoCropY in 2D modals. */
  photoPositionClass?: string;
  shirtColor: string;
  hairColor: string;
  skinTone: string;
  gender: AvatarGender;
  wavePhaseOffset?: number;
}

export const TEACHER_TRIBUTE_TITLE = 'NOSSA HOMENAGEM A QUEM NOS ENSINOU';

export const TEACHER_TRIBUTE_MESSAGE =
  'Por trás de cada aprendizado, cada conquista e cada passo dessa caminhada, estiveram pessoas que acreditaram em nós. Aos nossos professores, que compartilharam conosco este ano, ensinaram, orientaram e fizeram parte da nossa história, deixamos nossa gratidão. Esta conquista também tem um pouco de vocês.';

export const TEACHER_TRIBUTE_RESERVED_SLOTS = 4;

export const TEACHER_TRIBUTES: TeacherTributeSpec[] = [
  {
    id: 'prof-adriana',
    slotIndex: 0, // Lado esquerdo (moldura 1)
    name: 'Adriana',
    role: 'Professora',
    photoUrl: '/assets/aistudio/IMG-20261207-WA0002_eca40bb6.jpg',
    photoCropY: 0.62,
    photoPositionClass: 'object-[50%_62%]',
    shirtColor: '#8d846c',
    hairColor: '#2c1e18',
    skinTone: '#e2a984',
    gender: 'feminino',
    wavePhaseOffset: 0,
  },
  {
    id: 'prof-eduardo',
    slotIndex: 1, // Lado esquerdo (moldura 2 — ao lado da Adriana)
    name: 'Eduardo',
    role: 'Professor',
    photoUrl: '/assets/aistudio/file_00000000a01c820eb853f46fc3ba048f_62071dc1.png',
    shirtColor: '#b7d0e8',
    hairColor: '#1f1a17',
    skinTone: '#d99e78',
    gender: 'masculino',
    wavePhaseOffset: 0.7,
  },
  {
    id: 'prof-manuela',
    slotIndex: 2, // Lado direito (moldura 3)
    name: 'Manuela',
    role: 'Professora',
    photoUrl: '/assets/aistudio/file_000000000fb4820e8bd2d120a7d45397_bd7bbeb2.png',
    shirtColor: '#11161d',
    hairColor: '#7a684b',
    skinTone: '#e5b18e',
    gender: 'feminino',
    wavePhaseOffset: 1.4,
  },
  {
    id: 'prof-joyce',
    slotIndex: 3, // Lado direito (moldura 4)
    name: 'Joyce',
    role: 'Professora',
    photoUrl: '/assets/aistudio/file_00000000afa0820e922931b548db1630_d85b8c4e.png',
    shirtColor: '#c8a986',
    hairColor: '#1f1916',
    skinTone: '#d99e78',
    gender: 'feminino',
    wavePhaseOffset: 2.6,
  },
];
