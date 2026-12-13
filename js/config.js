// Todos os números de balanceamento ficam aqui, separados da lógica.
// Para criar um inimigo, arma ou herói novo, basta adicionar uma entrada.

import { ASAKUSA_ARENA } from './data/asakusa.js';
import { KYOTO_ARENA } from './data/kyoto.js';
import { PATIO_ARENA } from './data/patio.js';

export const RUN = {
  duration: 600, // 10 minutos para vencer
  maxEnemies: 320,
  maxGems: 450,
  spawnRadiusPadding: 80, // distância além da borda da tela onde os yokais surgem
  ultimateCharge: 60, // abates para encher a barra do especial
  critChance: 0.05, // chance de cada golpe no yokai ser crítico
  critMultiplier: 2, // dano do golpe crítico
};

// ---------- Sprites ----------
// Arte dos personagens, pré-renderizada a partir dos modelos 3D (guia em
// docs/ARTE_PERSONAGENS.md). Cada animação é um arquivo PNG em que:
//   colunas = quadros da animação (da esquerda para a direita)
//   linhas  = direções, na ordem: leste, sudeste, sul, sudoeste, oeste,
//             noroeste, norte, nordeste (sentido horário, como a tela)
// Arquivo: <path>/<id do herói>/<animação>.png
// Herói sem id em `heroes` continua com o desenho de círculo.
export const SPRITES = {
  path: 'assets/sprites/heroes',
  frameSize: 128, // lado de cada quadro no arquivo, em pixels
  drawSize: 76, // lado do quadro na tela, em pixels do jogo
  feetAt: 0.85, // altura dos pés dentro do quadro, de 0 (topo) a 1 (base)
  groundOffset: 12, // quanto os pés ficam abaixo do centro do herói no jogo, em pixels
  directions: 8,
  runSpeed: 20, // acima dessa velocidade o herói usa a animação de andar
  animations: {
    idle: { frames: 4, fps: 6 },
    run: { frames: 6, fps: 12 },
  },
  heroes: ['akari', 'daichi', 'yumi'], // ids com arte pronta
};

// Arte dos yokais: um arquivo `move.png` por yokai (6 quadros x 8 direções, mesmo formato dos heróis),
// em <path>/<id>/move.png. O yokai olha para o herói. Yokai sem arte continua com o círculo.
// Lado do quadro na tela = raio do yokai x `scale`, então cada um cresce com o tamanho dele no jogo.
export const YOKAI_SPRITES = {
  path: 'assets/sprites/yokai',
  animation: { frames: 6, fps: 10 },
  groundOffset: 0.5, // quanto os pés ficam abaixo do centro, em frações do raio
  scale: { hitodama: 6.4, kappa: 5.8, karakasa: 6.2, oni: 5.0, gashadokuro: 4.3, kitsune: 5.8, tengu: 5.4 },
};

// Peças de cenário renderizadas do Blender (tools/blender/cenario.py): um PNG de uma vista por peça.
// `size` é o lado do quadro na tela. Sem o arquivo, o renderer desenha a peça com formas simples.
export const PROPS = {
  path: 'assets/sprites/props',
  frameSize: 192,
  baseAt: 0.84, // altura da base da peça dentro do quadro, de 0 (topo) a 1 (base)
  size: { torii: 118, ishidoro: 82, momiji: 128, estatua: 77, chochin: 77, pilar: 99, pedra: 154, sino: 140, sakura: 140, boneco: 90, poste: 123, vending: 79, hovercar: 118, yatai: 118, holotorre: 128, painel: 140, lanterna: 118, portao: 246, toriiG: 256, cedro: 307, bambu: 146 }, // 32 px por unidade do Blender
};

// Armas renderizadas do Blender (tools/blender/armas.py): ícones para as cartas e sprites vistos de cima
// para o que voa na tela. `size` é o lado do quadro na tela. Sem o arquivo, o jogo desenha formas simples.
export const WEAPON_ART = {
  iconPath: 'assets/sprites/armas',
  projectilePath: 'assets/sprites/projeteis',
  size: { shuriken: 28, fuma: 46, ofuda: 30, granselo: 48, foice: 42, kunai: 42 },
};

// Habilidades renderizadas do Blender (tools/blender/habilidades.py): amuletos das virtudes (passivas)
// e os efeitos dos especiais. Sem o arquivo, o jogo desenha as formas simples de antes.
export const ABILITY_ART = {
  iconPath: 'assets/sprites/habilidades',
  effectPath: 'assets/sprites/efeitos',
  effects: ['corte', 'selo'],
};

// ---------- Heróis ----------
// Estudantes da Academia Kizuna, cada um com uma arma inicial.
export const HEROES = [
  {
    id: 'akari',
    name: 'Akari Tsujimoto',
    role: 'Ninja',
    glyph: '忍',
    color: '#ff4d8d',
    description: 'A mais rápida da academia. Lança shurikens no yokai mais próximo.',
    stats: { maxHp: 88, speed: 215, damage: 1, area: 1, cooldown: 0.95 },
    weapon: 'shuriken',
    ultimate: { name: 'Tempestade de Kunai', damage: 120 },
  },
  {
    id: 'daichi',
    name: 'Daichi Morikawa',
    role: 'Samurai',
    glyph: '侍',
    color: '#ffb020',
    description: 'Lento, mas cada corte de katana derruba vários yokais de uma vez.',
    stats: { maxHp: 130, speed: 168, damage: 1.25, area: 1, cooldown: 1 },
    weapon: 'katana',
    ultimate: { name: 'Corte do Horizonte', damage: 200 },
  },
  {
    id: 'yumi',
    name: 'Yumi Shirakawa',
    role: 'Onmyōji',
    glyph: '陰',
    color: '#7c5cff',
    description: 'Maga dos selos. Seus ofuda explodem e atingem grupos inteiros.',
    stats: { maxHp: 105, speed: 185, damage: 1.05, area: 1.25, cooldown: 0.96 },
    weapon: 'ofuda',
    ultimate: { name: 'Selo dos Mil Ofuda', damage: 160 },
  },
];

// Cura que os yokais comuns soltam ao morrer: um onigiri pequeno, de vez em quando, e só enquanto o herói
// não está com a vida cheia. É pouca vida de propósito: ajuda a aguentar, mas não substitui desviar.
export const HEAL_DROP = {
  value: 2, // vida de cada onigiri pequeno
  chance: { hitodama: 0.004, kappa: 0.008, karakasa: 0.008, kitsune: 0.012, tengu: 0.015, oni: 0.04 },
};

// ---------- Yokais ----------
// dps = dano por segundo enquanto encosta no herói.
export const ENEMIES = {
  hitodama: {
    name: 'Hitodama',
    glyph: '魂',
    color: '#5ad1ff',
    hp: 10,
    speed: 90,
    dps: 11,
    radius: 11,
    xp: 1,
    coinChance: 0.03,
  },
  kappa: {
    name: 'Kappa',
    glyph: '河',
    color: '#3ecf6e',
    hp: 28,
    speed: 76,
    dps: 15,
    radius: 14,
    xp: 2,
    coinChance: 0.05,
  },
  karakasa: {
    name: 'Karakasa',
    glyph: '傘',
    color: '#ff9f43',
    hp: 18,
    speed: 128,
    dps: 13,
    radius: 12,
    xp: 2,
    coinChance: 0.05,
  },
  oni: {
    name: 'Oni',
    glyph: '鬼',
    color: '#ff5b4a',
    hp: 105,
    speed: 66,
    dps: 28,
    radius: 20,
    xp: 6,
    coinChance: 0.25,
  },
  // Kitsune: some e reaparece perto do herói. Enquanto some, não leva nem causa dano.
  kitsune: {
    name: 'Kitsune',
    glyph: '狐',
    color: '#ff7a59',
    hp: 28,
    speed: 100,
    dps: 14,
    radius: 13,
    xp: 3,
    coinChance: 0.06,
    blink: {
      interval: [3.2, 4.8], // segundos andando até sumir
      vanish: 0.55, // tempo sumida
      distance: [260, 340], // onde reaparece, a partir do herói (fora do alcance de contato)
      emerge: 0.75, // tempo materializando no ponto novo: aro de aviso, sem dar nem levar dano
    },
  },
  // Tengu: para, avisa e mergulha em linha reta, rápido, sem desviar.
  tengu: {
    name: 'Tengu',
    glyph: '天',
    color: '#7a89c9',
    hp: 44,
    speed: 72,
    dps: 20,
    radius: 15,
    xp: 4,
    coinChance: 0.08,
    dash: {
      interval: [3.4, 5.4], // segundos andando até o próximo mergulho
      warn: 0.65, // aviso parado, mostrando a direção
      speed: 440,
      duration: 0.55,
    },
  },
  gashadokuro: {
    name: 'Gashadokuro',
    glyph: '骸',
    color: '#e8e1ff',
    hp: 8000,
    speed: 64,
    dps: 45,
    radius: 46,
    xp: 60,
    coinChance: 1,
    coins: 25,
    boss: true,
    // Ataques do chefe: sempre avisam no chão antes de machucar.
    attack: {
      interval: 4.8, // segundos entre ataques
      enragedInterval: 3.0, // abaixo de 50% de vida
      enrageAt: 0.5,
      enrageSpeed: 1.3,
      slamRadius: 90,
      slamDamage: 22,
      slamDelay: 1.3,
      ringCount: 8, // marcas em círculo ao redor do chefe
      ringRadius: 70,
      ringDistance: 190,
      ringGap: 2, // marcas seguidas que ficam de fora: a porta para escapar
      poolDuration: 3.5, // a marca vira poça de maldição depois da explosão
      poolDps: 12,
      summon: 5, // hitodama chamados a cada terceiro ataque
    },
  },
};

// Quanto os yokais comuns ficam mais fortes com o tempo de partida.
export const SCALING = {
  hp: 2, // vida chega a +200% no minuto 10
  speed: 0.22, // velocidade chega a +22%
  damage: 0.45, // dano de contato chega a +45%
};

// Ritmo de surgimento dos yokais.
export const SPAWN = {
  startInterval: 0.9,
  intervalDecay: 0.0018, // por segundo de partida
  minInterval: 0.16,
  batchEvery: 80, // a cada N segundos, +1 yokai por grupo
};

// Quais yokais aparecem em cada fase da partida (em segundos).
export const WAVES = [
  { from: 0, pool: ['hitodama'] },
  { from: 30, pool: ['hitodama', 'hitodama', 'kappa'] },
  { from: 100, pool: ['hitodama', 'kappa', 'karakasa', 'kitsune'] },
  { from: 200, pool: ['kappa', 'karakasa', 'oni', 'kitsune', 'tengu', 'hitodama'] },
  { from: 380, pool: ['karakasa', 'oni', 'kappa', 'oni', 'tengu', 'kitsune'] },
];

// Chefes aparecem uma vez, no tempo indicado. hpMult multiplica a vida base.
export const BOSSES = [
  { at: 210, type: 'gashadokuro', hpMult: 0.2 },
  { at: 330, type: 'gashadokuro', hpMult: 0.6 },
  { at: 450, type: 'gashadokuro', hpMult: 1 },
  { at: 550, type: 'gashadokuro', hpMult: 1.4 },
];

// Eventos: um círculo de yokais fecha em volta do herói, com uma brecha para fugir.
export const EVENTS = [
  { at: 130, enemy: 'hitodama', count: 34, label: 'Cerco de almas!' },
  { at: 250, enemy: 'karakasa', count: 26, label: 'Cerco de guarda-chuvas!' },
  { at: 370, enemy: 'kappa', count: 30, label: 'Cerco dos Kappa!' },
  { at: 480, enemy: 'oni', count: 18, label: 'Cerco de Oni!' },
];

// Áreas de perigo no chão. Aparecem perto do herói, avisam em vermelho
// e explodem; a partir de poolFrom também deixam uma poça de maldição.
export const HAZARDS = {
  startAt: 40,
  interval: [7, 2.6], // intervalo no início e no fim da partida
  radius: [62, 92],
  delay: [1.5, 1.0], // tempo de aviso
  damage: [16, 34], // dano da explosão
  countEvery: 150, // a cada N segundos, +1 marca por rodada
  poolFrom: 200,
  poolDuration: 4,
  poolDps: 12,
  lead: 0.7, // mira à frente de onde o herói está indo
};

// ---------- Mapas ----------
// Cada mapa é uma arena infinita com cenário, paleta, ondas de yokais, chefes e eventos próprios.
// `unlock` diz o que libera o mapa: vencer uma partida em outro mapa. Sem `unlock`, já nasce liberado.
export const MAPS = [
  {
    id: 'asakusa',
    name: 'Neo-Tóquio · Asakusa',
    city: 'Tóquio',
    description: 'Ruas de neon, lanternas e portões torii. O mapa de introdução.',
    scenery: 'asakusa',
    arena: ASAKUSA_ARENA,
    ambient: 'rain',
    surface: 'wet', // som dos passos
    palette: {
      skyTop: '#120c24',
      skyBottom: '#0a0716',
      grid: 'rgba(124, 92, 255, 0.12)',
      petal: 'rgba(255, 170, 200, 0.75)',
      accent: '#ff4d8d',
    },
    victoryText: 'Vitória! Neo-Tóquio está a salvo',
    waves: WAVES,
    bosses: BOSSES,
    events: EVENTS,
    unlock: null,
  },
  {
    id: 'kyoto',
    name: 'Caminho dos Mil Torii',
    city: 'Kyoto',
    description: 'Corredores de portões vermelhos na montanha. Aqui as Kitsune e os Tengu mandam.',
    scenery: 'kyoto',
    arena: KYOTO_ARENA,
    ambient: 'fireflies',
    surface: 'gravel',
    palette: {
      skyTop: '#1d0a0e',
      skyBottom: '#0c0407',
      grid: 'rgba(255, 91, 74, 0.10)',
      petal: 'rgba(255, 140, 60, 0.85)',
      accent: '#ff5b4a',
    },
    victoryText: 'Vitória! O caminho dos torii está livre',
    waves: [
      { from: 0, pool: ['hitodama'] },
      { from: 25, pool: ['hitodama', 'kitsune'] },
      { from: 90, pool: ['hitodama', 'kitsune', 'tengu'] },
      { from: 190, pool: ['kitsune', 'tengu', 'oni', 'karakasa'] },
      { from: 370, pool: ['tengu', 'kitsune', 'oni', 'kappa'] },
    ],
    bosses: [
      { at: 210, type: 'gashadokuro', hpMult: 0.2 },
      { at: 330, type: 'gashadokuro', hpMult: 0.6 },
      { at: 450, type: 'gashadokuro', hpMult: 1 },
      { at: 550, type: 'gashadokuro', hpMult: 1.4 },
    ],
    events: [
      { at: 120, enemy: 'kitsune', count: 26, label: 'Cerco das Kitsune!' },
      { at: 240, enemy: 'tengu', count: 16, label: 'Revoada de Tengu!' },
      { at: 340, enemy: 'hitodama', count: 38, label: 'Cerco de almas!' },
      { at: 470, enemy: 'oni', count: 18, label: 'Cerco de Oni!' },
    ],
    unlock: { type: 'vitoria', map: 'asakusa' },
  },
];

/** Mapa de teste feito no Blender (tools/blender/patio.py): arena fechada com obstáculos. */
MAPS.push({
  id: 'patio',
  name: 'Pátio da Academia',
  city: 'Tóquio · teste',
  description: 'Arena fechada feita no Blender, com pilares, pedras, sino, sakuras e um lago no caminho.',
  scenery: 'patio',
  palette: {
    skyTop: '#1b1730',
    skyBottom: '#100c20',
    grid: 'rgba(124, 92, 255, 0.10)',
    petal: 'rgba(255, 170, 200, 0.8)',
    accent: '#c58bff',
  },
  victoryText: 'Vitória! O pátio da Academia está a salvo',
  waves: WAVES,
  bosses: BOSSES,
  events: EVENTS,
  unlock: null,
  test: true,
  arena: PATIO_ARENA,
  ambient: 'fireflies',
  surface: 'stone',
});

export const mapById = (id) => MAPS.find((map) => map.id === id) ?? MAPS[0];

/** Mapa liberado? Sem `unlock`, sim; com `unlock`, só depois de vencer o mapa pedido. */
export const isMapUnlocked = (map, wins = {}) => !map.unlock || Boolean(wins[map.unlock.map]);

// ---------- Armas ----------
// Cada nível é uma linha com os atributos daquele nível (1 a 5).
export const WEAPONS = {
  shuriken: {
    name: 'Shuriken',
    description: 'Atira no yokai mais próximo.',
    levels: [
      { damage: 10, cooldown: 0.75, count: 1, pierce: 1, speed: 520 },
      { damage: 13, cooldown: 0.7, count: 2, pierce: 1, speed: 540 },
      { damage: 16, cooldown: 0.62, count: 2, pierce: 2, speed: 560 },
      { damage: 19, cooldown: 0.55, count: 3, pierce: 2, speed: 580 },
      { damage: 22, cooldown: 0.5, count: 4, pierce: 3, speed: 600 },
    ],
  },
  katana: {
    name: 'Katana',
    description: 'Corte em arco no yokai mais próximo.',
    levels: [
      { damage: 28, cooldown: 1.05, radius: 90, arc: 2.5 },
      { damage: 35, cooldown: 0.97, radius: 100, arc: 2.7 },
      { damage: 43, cooldown: 0.9, radius: 110, arc: 3.0 },
      { damage: 52, cooldown: 0.84, radius: 120, arc: 3.4 },
      { damage: 64, cooldown: 0.76, radius: 135, arc: 3.9 },
    ],
  },
  ofuda: {
    name: 'Ofuda',
    description: 'Talismã que explode em área.',
    levels: [
      { damage: 20, cooldown: 1.35, count: 1, radius: 58, range: 360 },
      { damage: 25, cooldown: 1.25, count: 2, radius: 64, range: 380 },
      { damage: 31, cooldown: 1.15, count: 2, radius: 74, range: 400 },
      { damage: 38, cooldown: 1.05, count: 3, radius: 82, range: 420 },
      { damage: 47, cooldown: 0.92, count: 4, radius: 92, range: 450 },
    ],
  },
  kitsunebi: {
    name: 'Kitsunebi',
    description: 'Chamas de raposa giram ao seu redor.',
    levels: [
      { damage: 9, count: 2, radius: 78, spin: 3.0, tick: 0.45 },
      { damage: 12, count: 3, radius: 84, spin: 3.2, tick: 0.42 },
      { damage: 15, count: 3, radius: 92, spin: 3.5, tick: 0.4 },
      { damage: 18, count: 4, radius: 98, spin: 3.8, tick: 0.36 },
      { damage: 23, count: 5, radius: 108, spin: 4.2, tick: 0.32 },
    ],
  },
  kusarigama: {
    name: 'Kusarigama',
    description: 'Foice presa a uma corrente: sai, corta tudo no caminho e volta.',
    levels: [
      { damage: 13, cooldown: 1.95, count: 1, range: 190, speed: 520 },
      { damage: 16, cooldown: 1.8, count: 1, range: 215, speed: 540 },
      { damage: 19, cooldown: 1.7, count: 2, range: 235, speed: 560 },
      { damage: 23, cooldown: 1.55, count: 2, range: 255, speed: 580 },
      { damage: 28, cooldown: 1.4, count: 3, range: 280, speed: 600 },
    ],
  },
  taiko: {
    name: 'Tambor Taiko',
    description: 'Onda de choque que empurra os yokais.',
    levels: [
      { damage: 16, cooldown: 2.8, radius: 115, knockback: 160 },
      { damage: 21, cooldown: 2.6, radius: 130, knockback: 180 },
      { damage: 26, cooldown: 2.4, radius: 145, knockback: 200 },
      { damage: 32, cooldown: 2.15, radius: 160, knockback: 220 },
      { damage: 40, cooldown: 1.9, radius: 180, knockback: 260 },
    ],
  },
};

// ---------- Evoluções ----------
// Arma no nível máximo + a passiva certa (a partir do nível 1) abrem uma carta de evolução na subida de nível.
// A arma evoluída ocupa o mesmo espaço, tem um nível só e se comporta como a arma de origem (`kind`).
export const EVOLUTIONS = [
  { weapon: 'shuriken', passive: 'vento', into: 'fuma' },
  { weapon: 'katana', passive: 'forca', into: 'aurora' },
  { weapon: 'ofuda', passive: 'amplitude', into: 'granselo' },
  { weapon: 'kitsunebi', passive: 'foco', into: 'novechamas' },
  { weapon: 'taiko', passive: 'vigor', into: 'trovao' },
];

Object.assign(WEAPONS, {
  fuma: {
    name: 'Fūma Tempestade',
    description: 'Uma rajada de sete shurikens gigantes que atravessam tudo.',
    evolved: true,
    kind: 'shuriken',
    levels: [{ damage: 28, cooldown: 0.48, count: 7, pierce: 6, speed: 660 }],
  },
  aurora: {
    name: 'Lâmina da Aurora',
    description: 'Um corte em volta de você inteiro, forte e rápido.',
    evolved: true,
    kind: 'katana',
    levels: [{ damage: 95, cooldown: 0.7, radius: 150, arc: 6.4 }],
  },
  granselo: {
    name: 'Grande Selo',
    description: 'Seis talismãs enormes que explodem em área.',
    evolved: true,
    kind: 'ofuda',
    levels: [{ damage: 58, cooldown: 0.9, count: 6, radius: 115, range: 480 }],
  },
  novechamas: {
    name: 'Nove Chamas',
    description: 'Nove chamas de raposa giram em volta de você, mais rápidas.',
    evolved: true,
    kind: 'kitsunebi',
    color: '#c58bff',
    levels: [{ damage: 28, count: 9, radius: 125, spin: 4.6, tick: 0.28 }],
  },
  trovao: {
    name: 'Trovão de Raijin',
    description: 'O taiko vira trovão: onda enorme que joga os yokais longe.',
    evolved: true,
    kind: 'taiko',
    color: '#9ad0ff',
    levels: [{ damage: 88, cooldown: 1.35, radius: 260, knockback: 340 }],
  },
});

export const MAX_WEAPONS = 4;

// ---------- Melhorias passivas (escolhidas ao subir de nível) ----------
export const PASSIVES = {
  forca: { name: 'Força', description: '+10% de dano', apply: (s) => (s.damage *= 1.1) },
  foco: { name: 'Foco', description: '-8% de recarga das armas', apply: (s) => (s.cooldown *= 0.92) },
  vigor: {
    name: 'Vigor',
    description: '+20 de vida máxima e cura 20',
    apply: (s, player) => {
      s.maxHp += 20;
      player.hp = Math.min(s.maxHp, player.hp + 20);
    },
  },
  vento: { name: 'Passo do Vento', description: '+8% de velocidade', apply: (s) => (s.speed *= 1.08) },
  ima: { name: 'Ímã Espiritual', description: '+30% de alcance para coletar', apply: (s) => (s.magnet *= 1.3) },
  amplitude: { name: 'Amplitude', description: '+10% de área dos golpes', apply: (s) => (s.area *= 1.1) },
};

export const MAX_PASSIVE_LEVEL = 5;

// Quando não há mais nada para melhorar, estas opções aparecem.
export const FALLBACK_REWARDS = {
  onigiri: { name: 'Onigiri', description: 'Recupera 30 de vida' },
  bolsa: { name: 'Bolsa de Moedas', description: '+15 moedas' },
};

// ---------- Dojo: melhorias permanentes compradas com moedas ----------
export const META_UPGRADES = [
  { id: 'vida', name: 'Treino de Resistência', description: '+10 de vida máxima', maxLevel: 5, baseCost: 25 },
  { id: 'poder', name: 'Treino de Força', description: '+5% de dano', maxLevel: 5, baseCost: 60 },
  { id: 'rapidez', name: 'Treino de Corrida', description: '+4% de velocidade', maxLevel: 5, baseCost: 35 },
  { id: 'ima', name: 'Meditação', description: '+15% de alcance para coletar', maxLevel: 5, baseCost: 25 },
  { id: 'fortuna', name: 'Gato da Sorte', description: '+10% de moedas por partida', maxLevel: 5, baseCost: 70 },
  { id: 'cura', name: 'Chá Verde', description: 'Regenera 0,3 de vida por segundo', maxLevel: 5, baseCost: 80 },
];

export const metaUpgradeCost = (upgrade, level) => Math.round(upgrade.baseCost * (1 + level * 0.8));

// ---------- Progressão de nível ----------
export const xpToNextLevel = (level) => Math.floor(1 + level * 3 + Math.pow(level, 2.2));
