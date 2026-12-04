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
export type SoundTrackId = 'manha' | 'quadra' | 'natureza' | 'off';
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
  | 'add_points_50'
  | 'collect_all_seeds'
  | 'grant_spray';

export interface AdminWorldState {
  skyPreset: SkyPreset;
  rain: boolean;
  frozen: boolean;
  ballGravity: 'normal' | 'lua' | 'turbo';
  chalkboardText: string;
  announcement: string;
  announcementAt: number;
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
  '#e07a1f',
  '#2f6fa8',
  '#3f7a2a',
  '#c0392b',
  '#8e44ad',
  '#d4a017',
  '#16a085',
  '#e84393',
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
  { id: 'goleiro', label: 'Goleiro', description: 'Defende o gol com alcance maior e saída rápida' },
  { id: 'zagueiro', label: 'Zagueiro', description: 'Protege a defesa com desarme e passe longo' },
  { id: 'meia', label: 'Meia', description: 'Distribui jogadas e conduz a bola no meio' },
  { id: 'atacante', label: 'Atacante', description: 'Chute mais forte e foco em marcar gols' },
];

export const SOUNDTRACKS: { id: SoundTrackId; label: string; description: string }[] = [
  { id: 'manha', label: 'Manhã na Escola', description: 'Marimba leve e violão suave' },
  { id: 'quadra', label: 'Energia na Quadra', description: 'Batida lo-fi alegre e rítmica' },
  { id: 'natureza', label: 'Natureza & Horta', description: 'Brisa calma e sons da manhã' },
  { id: 'off', label: 'Sem trilha', description: 'Apenas efeitos sonoros' },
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

export const EXHIBITION_PROJECTS: ExhibitionProject[] = [
  {
    id: 'proj-pneus',
    room: 'Sala 1',
    title: 'Horta Vertical e Canteiros em Pneus',
    authors: 'Turma 7º Ano A · Ciências',
    summary:
      'Reaproveitamento de pneus usados como canteiros individuais com drenagem no fundo e controle de umidade.',
    details: [
      'Cada pneu comporta cerca de 346 litros de substrato preparado.',
      'Os furos na base evitam o acúmulo de água e a proliferação de insetos.',
      'Reduz o descarte irregular e ensina medição geométrica na prática.',
    ],
    accentColor: '#3f7a2a',
  },
  {
    id: 'proj-compostagem',
    room: 'Sala 1',
    title: 'Compostagem Escolar e Solo Vivo',
    authors: 'Turma 8º Ano B · Biologia',
    summary:
      'Transformação de folhas secas e restos vegetais da merenda em adubo orgânico rico para os canteiros.',
    details: [
      'Alternância entre material seco (folhas e serragem) e material úmido.',
      'Reduz o lixo orgânico escolar e elimina a necessidade de fertilizantes químicos.',
      'O composto pronto escurece, perde odor forte e nutre as raízes.',
    ],
    accentColor: '#8a5a2b',
  },
  {
    id: 'proj-irrigacao',
    room: 'Sala 2',
    title: 'Torre de Água e Rega Inteligente',
    authors: 'Turma 9º Ano A · Geografia & Física',
    summary:
      'Uso da gravidade a partir da torre central para distribuir água pelos canteiros nos horários de menor evaporação.',
    details: [
      'Regas no início da manhã ou fim da tarde economizam até 35% de água.',
      'A cobertura morta de palha mantém o solo fresco por mais tempo.',
      'Tubulação aparente ajuda os alunos a entender pressão e vazão.',
    ],
    accentColor: '#2f6fa8',
  },
  {
    id: 'proj-sombrite',
    room: 'Sala 2',
    title: 'Microclima sob Tela Sombrite',
    authors: 'Turma 6º Ano C · Projeto Horta',
    summary:
      'Comparação do desenvolvimento de alface e couve em áreas protegidas por sombrite contra radiação solar intensa.',
    details: [
      'A tela filtra o excesso de sol mantendo a passagem de vento e chuva.',
      'Folhas crescem mais macias e sofrem menos estresse térmico no verão.',
      'Protege as mudas jovens logo após o transplante.',
    ],
    accentColor: '#6b4a8c',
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
    title: 'Horta Principal & Composteira',
    areaLabel: '5 Canteiros + Compostagem',
    description:
      'Espaço central de cultivo com alface, couve, cebolinha, tomate, ervas e estação de compostagem escolar que transforma folhas em adubo.',
    highlights: [
      'Canteiros elevados com cobertura de palha',
      'Estação de compostagem interativa ao lado dos canteiros',
      'Irrigação conectada à torre de água',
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
    title: 'Torre de Água e Irrigação',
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
    id: 'coordenacao',
    title: 'Coordenação e Nicho do Corredor',
    areaLabel: 'Entrada Oeste · Portas Azuis e Corredor',
    description:
      'Mini coordenação logo à esquerda ao entrar pelas portas azuis e, no fim oeste do corredor principal, a parede vermelha afundada com duas portas trancadas e salas grandes ao fundo.',
    highlights: [
      'Coordenação equipada com balcão à esquerda das portas azuis',
      'Parede vermelha recuada no corredor ao lado da Coordenação',
      'Duas portas trancadas dando acesso a salas grandes com janelas nos fundos',
    ],
    camera: { t: [-52.0, 1.4, 2.2], dd: 18, th: -0.95, ph: 1.05 },
    walkSpawn: [-46.4, 1.2],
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
    n: 'Torre de água',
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
  { name: 'Horta principal', x: 4.6, z: -6, radius: 9 },
  { name: 'Quadra coberta', x: -6, z: -32, radius: 12 },
  { name: 'Mini quadra', x: -36.5, z: -33, radius: 7 },
  { name: 'Horta com sombrite', x: -45.7, z: -38.5, radius: 6 },
  { name: 'Torre de água', x: 6, z: 7, radius: 5 },
  { name: 'Escola', x: -24, z: 0, radius: 13 },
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
