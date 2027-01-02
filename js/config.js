// Todos os números de balanceamento ficam aqui, separados da lógica.
// Para criar um inimigo, arma ou herói novo, basta adicionar uma entrada.

import { ASAKUSA_ARENA } from './data/asakusa.js';
import { DOTONBORI_ARENA } from './data/dotonbori.js';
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
  scale: {
    hitodama: 6.4,
    kappa: 5.8,
    karakasa: 6.2,
    oni: 5.0,
    gashadokuro: 4.3,
    jorogumo: 4.6,
    omukade: 4.4,
    kitsune: 5.8,
    tengu: 5.4,
    rokurokubi: 5.6,
  },
  // Yokais com o modelo pronto em tools/blender/yokai.py mas sem o PNG renderizado ainda: o jogo não tenta
  // baixar a arte e desenha a forma simples. Tire daqui quando o move.png existir.
  pending: ['jorogumo', 'rokurokubi', 'omukade'],
};

// Peças de cenário renderizadas do Blender (tools/blender/cenario.py): um PNG de uma vista por peça.
// `size` é o lado do quadro na tela. Sem o arquivo, o renderer desenha a peça com formas simples.
export const PROPS = {
  path: 'assets/sprites/props',
  frameSize: 192,
  baseAt: 0.84, // altura da base da peça dentro do quadro, de 0 (topo) a 1 (base)
  size: {
    torii: 118,
    ishidoro: 82,
    momiji: 128,
    estatua: 77,
    chochin: 77,
    pilar: 99,
    pedra: 154,
    sino: 140,
    sakura: 140,
    boneco: 90,
    poste: 123,
    vending: 79,
    hovercar: 118,
    yatai: 118,
    holotorre: 128,
    painel: 140,
    lanterna: 118,
    portao: 246,
    toriiG: 256,
    cedro: 307,
    bambu: 146,
  }, // 32 px por unidade do Blender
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
    stats: { maxHp: 96, speed: 215, damage: 1, area: 1, cooldown: 0.95 },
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
    stats: { maxHp: 100, speed: 185, damage: 1.05, area: 1.2, cooldown: 1 },
    weapon: 'ofuda',
    ultimate: { name: 'Selo dos Mil Ofuda', damage: 160 },
  },
];

// Cura que os yokais comuns soltam ao morrer: um onigiri pequeno, de vez em quando, e só enquanto o herói
// não está com a vida cheia. É pouca vida de propósito: ajuda a aguentar, mas não substitui desviar.
export const HEAL_DROP = {
  value: 2, // vida de cada onigiri pequeno
  chance: { hitodama: 0.004, kappa: 0.008, karakasa: 0.008, kitsune: 0.012, tengu: 0.015, rokurokubi: 0.015, oni: 0.04 },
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
  // Rokurokubi: para longe do herói, mira (linha de aviso) e estica o pescoço numa linha reta.
  // O golpe acerta uma vez; depois o pescoço volta e ela segue andando devagar.
  rokurokubi: {
    name: 'Rokurokubi',
    glyph: '首',
    color: '#c79bff',
    hp: 40,
    speed: 58,
    dps: 12,
    radius: 14,
    xp: 4,
    coinChance: 0.08,
    neck: {
      interval: [3.4, 5.2], // segundos andando até o próximo bote
      range: 230, // só mira se o herói estiver até esta distância
      warn: 0.7, // parada mirando, com a linha de aviso
      strike: 0.18, // tempo para o pescoço esticar até o fim
      retract: 0.45, // tempo para o pescoço voltar
      length: 260,
      width: 16,
      damage: 10,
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
  jorogumo: {
    name: 'Jorōgumo',
    glyph: '蜘',
    color: '#c23a6b',
    hp: 7000,
    speed: 74,
    dps: 40,
    radius: 44,
    xp: 60,
    coinChance: 1,
    coins: 25,
    boss: true,
    // A aranha não explode o chão: prende. Teias deixam o herói lento e a rede o segura no lugar.
    attack: {
      kind: 'teia',
      interval: 4.4,
      enragedInterval: 2.9,
      enrageAt: 0.5,
      enrageSpeed: 1.25,
      webCount: 4, // teias lançadas em leque na direção do herói
      webRadius: 84,
      webDelay: 1.1,
      webDamage: 10,
      webDuration: 5, // segundos que a teia fica no chão
      webSlow: 0.45, // velocidade do herói dentro da teia (45%)
      netRadius: 72, // rede que cai em cima do herói
      netDelay: 1.25,
      netDamage: 16,
      rootTime: 1.1, // segundos preso quando a rede pega
      summon: 4, // kitsune chamadas a cada terceiro ataque
      summonType: 'kitsune',
    },
  },
  omukade: {
    name: 'Ōmukade',
    glyph: '蜈',
    color: '#c9612f',
    hp: 8500,
    speed: 70,
    dps: 45,
    radius: 48,
    xp: 70,
    coinChance: 1,
    coins: 30,
    boss: true,
    // A centopeia não prende nem explode o chão em volta de si: ela cerca. Enrola o corpo em volta do herói
    // com uma saída só, avança em linha reta pelo chão e chama kappa do canal.
    attack: {
      kind: 'cerco',
      interval: 4.6,
      enragedInterval: 3.0,
      enrageAt: 0.5,
      enrageSpeed: 1.25,
      coilCount: 12, // marcas em volta do herói
      coilGap: 3, // marcas seguidas que ficam de fora: a saída do cerco
      coilDistance: 165,
      coilRadius: 58,
      coilDelay: 1.5,
      coilDamage: 20,
      chargeLength: 560, // investida: fila de marcas do chefe até depois do herói
      chargeRadius: 52,
      chargeDelay: 1.0,
      chargeStagger: 0.06, // cada marca da fila explode um pouco depois da anterior, como o corpo passando
      chargeDamage: 24,
      summon: 4, // kappa chamados a cada terceiro ataque
      summonType: 'kappa',
      poolDuration: 3,
      poolDps: 10,
    },
  },
};

// Quanto os yokais comuns ficam mais fortes com o tempo de partida.
export const SCALING = {
  hp: 2, // vida chega a +200% no minuto 10
  speed: 0.22, // velocidade chega a +22%
  damage: 0.45, // dano de contato chega a +45%
};

// Nível de Ameaça: dificuldade opcional para quem já está forte (o Dojo cheio quase não perde).
// Cada nível deixa os yokais mais fortes e numerosos e dá mais moedas. O próximo só abre depois de vencer no atual.
export const THREAT = {
  max: 5,
  hp: 0.5, // vida dos yokais, por nível
  damage: 0.25, // dano dos yokais, por nível
  spawn: 0.08, // quanto o intervalo entre grupos encurta, por nível
  coins: 0.25, // moedas extras, por nível
  names: ['Calmaria', 'Inquietude', 'Agitação', 'Tormenta', 'Calamidade', 'Apocalipse'],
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
  { at: 550, type: 'gashadokuro', hpMult: 1.2 },
];

// Eventos: um círculo de yokais fecha em volta do herói, com uma brecha para fugir.
export const EVENTS = [
  { at: 130, enemy: 'hitodama', count: 34, label: 'Cerco de almas!' },
  { at: 250, enemy: 'karakasa', count: 26, label: 'Cerco de guarda-chuvas!' },
  { at: 370, enemy: 'kappa', count: 30, label: 'Cerco dos Kappa!' },
  { at: 420, kind: 'horde', enemy: 'hitodama', count: 40, label: 'Horda de almas!' }, // vem toda de um lado só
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
    // Regra especial: dentro dos corredores de torii o herói corre mais e os yokais andam mais devagar.
    rule: {
      id: 'corredor-torii',
      name: 'Corredores dos torii',
      text: 'Dentro dos corredores de torii o herói corre 20% mais rápido e os yokais andam 30% mais devagar.',
      heroSpeed: 1.2,
      yokaiSpeed: 0.7,
      // retângulos entre as pernas dos portões (centro e tamanho, em pixels do jogo)
      zones: [
        { x: 0, y: 541, w: 144, h: 400 },
        { x: 0, y: -541, w: 144, h: 400 },
      ],
    },
    ambient: 'fireflies',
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
      { from: 280, pool: ['kitsune', 'tengu', 'oni', 'karakasa', 'rokurokubi'] },
      { from: 370, pool: ['tengu', 'kitsune', 'oni', 'kappa', 'rokurokubi'] },
    ],
    // Kyoto alterna: o esqueleto abre e fecha, a aranha dos torii aparece no meio.
    bosses: [
      { at: 210, type: 'gashadokuro', hpMult: 0.2 },
      { at: 330, type: 'jorogumo', hpMult: 0.7 },
      { at: 450, type: 'gashadokuro', hpMult: 1 },
      { at: 550, type: 'jorogumo', hpMult: 1.5 },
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
});

/**
 * Mapas em obras: ficam fora de MAPS (o menu normal não mostra) e só aparecem com `?dev` no endereço.
 * São como o Pátio (`test`): não contam para missões, conquistas nem ranking. Quando a arte estiver
 * pronta, o mapa passa para MAPS e perde `wip` e `test`.
 */
export const WIP_MAPS = [
  {
    id: 'dotonbori',
    name: 'Canal de Dōtonbori',
    city: 'Osaka',
    description: 'Letreiros de neon refletidos no canal e a rua das barracas. Na água, quem manda é o kappa.',
    scenery: 'dotonbori',
    arena: DOTONBORI_ARENA,
    // Regra especial: a água do canal deixa todo mundo lento, menos o kappa, que nada. As pontes são terra firme.
    rule: {
      id: 'agua-canal',
      name: 'Água do canal',
      text: 'Na água do canal o herói anda 30% mais devagar e os yokais 20%, mas o kappa nada 30% mais rápido. As pontes são terra firme.',
      heroSpeed: 0.7,
      yokaiSpeed: 0.8,
      swimmers: { kappa: 1.3 },
      color: '#4cc3ff',
      tint: [76, 195, 255],
      zones: DOTONBORI_ARENA.canal,
      gaps: DOTONBORI_ARENA.pontes,
    },
    ambient: 'rain',
    palette: {
      skyTop: '#0c0a24',
      skyBottom: '#05040f',
      grid: 'rgba(55, 230, 255, 0.10)',
      petal: 'rgba(255, 90, 150, 0.8)',
      accent: '#37e6ff',
    },
    victoryText: 'Vitória! As luzes de Dōtonbori seguem acesas',
    waves: [
      { from: 0, pool: ['hitodama'] },
      { from: 25, pool: ['hitodama', 'hitodama', 'kappa'] },
      { from: 100, pool: ['hitodama', 'kappa', 'karakasa', 'kitsune'] },
      { from: 200, pool: ['kappa', 'karakasa', 'oni', 'kitsune'] },
      { from: 280, pool: ['kappa', 'karakasa', 'oni', 'kitsune', 'rokurokubi'] },
      { from: 330, pool: ['kappa', 'oni', 'tengu', 'rokurokubi', 'karakasa'] },
    ],
    // Os chefes de Tóquio e de Kyoto abrem caminho; a Ōmukade é a dona do canal e fecha a noite.
    bosses: [
      { at: 210, type: 'gashadokuro', hpMult: 0.2 },
      { at: 330, type: 'jorogumo', hpMult: 0.75 },
      { at: 450, type: 'omukade', hpMult: 0.9 },
      { at: 550, type: 'omukade', hpMult: 1.4 },
    ],
    events: [
      { at: 120, enemy: 'kappa', count: 28, label: 'Cardume de Kappa!' },
      { at: 250, enemy: 'oni', count: 12, label: 'Cerco de Oni!' },
      { at: 360, kind: 'horde', enemy: 'hitodama', count: 40, label: 'Horda de almas!' },
      { at: 480, enemy: 'kappa', count: 34, label: 'Cardume de Kappa!' },
    ],
    unlock: { type: 'vitoria', map: 'kyoto' },
    wip: true,
    test: true,
  },
];

/** `?dev` no endereço: liga a prévia dos mapas em obras. Fora do navegador (testes, ferramentas), desligado. */
export const DEV_MODE = typeof window !== 'undefined' && new URL(window.location.href).searchParams.has('dev');

export const mapById = (id) => MAPS.find((map) => map.id === id) ?? WIP_MAPS.find((map) => map.id === id) ?? MAPS[0];

/**
 * Mapa liberado? Sem `unlock`, sim; com `unlock`, só depois de vencer o mapa pedido.
 * Mapa em obras: só com `?dev` (e aí sem pedir vitória). Assim um save que escolheu a prévia volta para
 * Asakusa quando o jogo abre sem `?dev`.
 */
export const isMapUnlocked = (map, wins = {}, dev = DEV_MODE) => (map.wip ? dev : !map.unlock || Boolean(wins[map.unlock.map]));

// ---------- Armas ----------
// Cada nível é uma linha com os atributos daquele nível (1 a 5).
export const WEAPONS = {
  shuriken: {
    name: 'Shuriken',
    description: 'Atira no yokai mais próximo.',
    levels: [
      { damage: 11, cooldown: 0.75, count: 1, pierce: 1, speed: 520 },
      { damage: 14, cooldown: 0.7, count: 2, pierce: 1, speed: 540 },
      { damage: 17, cooldown: 0.62, count: 2, pierce: 2, speed: 560 },
      { damage: 20, cooldown: 0.55, count: 3, pierce: 2, speed: 580 },
      { damage: 23, cooldown: 0.5, count: 4, pierce: 3, speed: 600 },
    ],
  },
  katana: {
    name: 'Katana',
    description: 'Corte em arco no yokai mais próximo.',
    levels: [
      { damage: 30, cooldown: 1.05, radius: 90, arc: 2.5 },
      { damage: 38, cooldown: 0.97, radius: 100, arc: 2.7 },
      { damage: 46, cooldown: 0.9, radius: 110, arc: 3.0 },
      { damage: 56, cooldown: 0.84, radius: 120, arc: 3.4 },
      { damage: 69, cooldown: 0.76, radius: 135, arc: 3.9 },
    ],
  },
  ofuda: {
    name: 'Ofuda',
    description: 'Talismã que explode em área.',
    levels: [
      { damage: 21, cooldown: 1.35, count: 1, radius: 58, range: 360 },
      { damage: 27, cooldown: 1.25, count: 2, radius: 64, range: 380 },
      { damage: 33, cooldown: 1.15, count: 2, radius: 74, range: 400 },
      { damage: 40, cooldown: 1.05, count: 3, radius: 82, range: 420 },
      { damage: 50, cooldown: 0.92, count: 4, radius: 92, range: 450 },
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
      { damage: 22, cooldown: 1.55, count: 2, range: 255, speed: 580 },
      { damage: 26, cooldown: 1.4, count: 3, range: 280, speed: 600 },
    ],
  },
  taiko: {
    name: 'Tambor Taiko',
    description: 'Onda de choque que empurra os yokais.',
    levels: [
      { damage: 18, cooldown: 2.8, radius: 115, knockback: 160 },
      { damage: 23, cooldown: 2.6, radius: 130, knockback: 180 },
      { damage: 28, cooldown: 2.4, radius: 145, knockback: 200 },
      { damage: 35, cooldown: 2.15, radius: 160, knockback: 220 },
      { damage: 43, cooldown: 1.9, radius: 180, knockback: 260 },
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
  { weapon: 'kusarigama', passive: 'bambu', into: 'ryujin' },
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
  ryujin: {
    name: 'Corrente de Ryūjin',
    description: 'Cinco foices de jade numa corrente de ouro, que vão longe e voltam cortando.',
    evolved: true,
    kind: 'kusarigama',
    color: '#7dffc4',
    levels: [{ damage: 52, cooldown: 1.05, count: 5, range: 340, speed: 700, blade: 22 }],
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
  // Soma com a Couraça de Bambu do Dojo sem passar de 100%: cada nível corta 6% do dano que ainda passa.
  bambu: { name: 'Armadura de Bambu', description: '-6% de dano recebido', apply: (s) => (s.armor = 1 - (1 - s.armor) * 0.94) },
};

export const MAX_PASSIVE_LEVEL = 5;

// Quando não há mais nada para melhorar, estas opções aparecem.
export const FALLBACK_REWARDS = {
  onigiri: { name: 'Onigiri', description: 'Recupera 30 de vida' },
  bolsa: { name: 'Bolsa de Moedas', description: '+15 moedas' },
};

// Baú dourado: cai quando um chefe é derrotado. Ao abrir, o herói escolhe 1 entre 3 recompensas raras.
export const CHEST = {
  art: 'assets/sprites/itens/bau.png', // arte 3D do Blender (tools/blender/bau.py); sem ela o jogo desenha o baú simples
  artSize: 56, // lado do quadro na tela
  radius: 16, // tamanho para pegar o baú (ele não é puxado pelo ímã)
  coins: 40,
  forgeLevels: 2,
};
export const CHEST_REWARDS = {
  forja: { name: 'Forja Sagrada', description: 'Sua arma mais fraca sobe 2 níveis', icon: '⚒️' },
  banquete: { name: 'Banquete', description: 'Recupera toda a vida', icon: '🍱' },
  tesouro: { name: 'Tesouro do Chefe', description: `+${CHEST.coins} moedas`, icon: '💰' },
  kizuna: { name: 'Laço Pleno', description: 'Enche o golpe especial na hora', icon: '✨' },
};

// ---------- Dojo: melhorias permanentes compradas com moedas ----------
// Quatro caminhos, com pré-requisitos entre as melhorias, a maestria de cada herói e a Faixa Preta no fim.
// Cada `effect` é o que um nível dá (o Game soma `nível x effect` nos atributos).
export const META_BRANCHES = [
  { id: 'corpo', name: 'Corpo', description: 'Aguentar mais e se recuperar.', color: '#ff5b6e' },
  { id: 'arma', name: 'Lâmina', description: 'Bater mais forte, mais rápido e mais longe.', color: '#ffb020' },
  { id: 'espirito', name: 'Espírito', description: 'Evoluir mais rápido e ter mais escolhas.', color: '#8a6bff' },
  { id: 'fortuna', name: 'Fortuna', description: 'Mais moedas e mais sorte.', color: '#3ecf6e' },
  { id: 'mestre', name: 'Maestria', description: 'Treino pessoal de cada herói e a Faixa Preta.', color: '#5ad1ff' },
];

export const META_UPGRADES = [
  // Corpo
  { id: 'vida', branch: 'corpo', name: 'Treino de Resistência', description: '+10 de vida máxima', maxLevel: 5, baseCost: 25, effect: 10 },
  {
    id: 'cura',
    branch: 'corpo',
    name: 'Chá Verde',
    description: 'Regenera 0,15 de vida por segundo',
    maxLevel: 5,
    baseCost: 80,
    effect: 0.15,
  },
  {
    id: 'armadura',
    branch: 'corpo',
    name: 'Couraça de Bambu',
    description: '-1% de dano recebido',
    maxLevel: 5,
    baseCost: 90,
    effect: 0.01,
    requires: [{ id: 'vida', level: 3 }],
  },
  {
    id: 'folego',
    branch: 'corpo',
    name: 'Fôlego do Tigre',
    description: '+0,03 s de proteção depois de um golpe',
    maxLevel: 4,
    baseCost: 100,
    effect: 0.03,
    requires: [{ id: 'cura', level: 2 }],
  },
  // Lâmina
  { id: 'poder', branch: 'arma', name: 'Treino de Força', description: '+5% de dano', maxLevel: 5, baseCost: 60, effect: 0.05 },
  {
    id: 'foco',
    branch: 'arma',
    name: 'Concentração',
    description: '-1,5% de recarga das armas',
    maxLevel: 5,
    baseCost: 110,
    effect: 0.015,
    requires: [{ id: 'poder', level: 2 }],
  },
  {
    id: 'alcance',
    branch: 'arma',
    name: 'Golpe Amplo',
    description: '+2% de área dos golpes',
    maxLevel: 5,
    baseCost: 100,
    effect: 0.02,
    requires: [{ id: 'poder', level: 2 }],
  },
  {
    id: 'critico',
    branch: 'arma',
    name: 'Olho de Águia',
    description: '+1% de chance de golpe crítico',
    maxLevel: 5,
    baseCost: 120,
    effect: 0.01,
    requires: [{ id: 'foco', level: 2 }],
  },
  // Espírito
  {
    id: 'rapidez',
    branch: 'espirito',
    name: 'Treino de Corrida',
    description: '+4% de velocidade',
    maxLevel: 5,
    baseCost: 35,
    effect: 0.04,
  },
  {
    id: 'ima',
    branch: 'espirito',
    name: 'Meditação',
    description: '+15% de alcance para coletar',
    maxLevel: 5,
    baseCost: 25,
    effect: 0.15,
  },
  {
    id: 'sabedoria',
    branch: 'espirito',
    name: 'Sabedoria dos Anciãos',
    description: '+4% de experiência',
    maxLevel: 5,
    baseCost: 90,
    effect: 0.04,
    requires: [{ id: 'ima', level: 2 }],
  },
  {
    id: 'kizuna',
    branch: 'espirito',
    name: 'Eco do Kizuna',
    description: '+5% de carga do especial por abate',
    maxLevel: 5,
    baseCost: 100,
    effect: 0.05,
    requires: [{ id: 'sabedoria', level: 1 }],
  },
  {
    id: 'cartas',
    branch: 'espirito',
    name: 'Mestre das Cartas',
    description: '+1 troca de cartas por partida',
    maxLevel: 3,
    baseCost: 150,
    effect: 1,
    requires: [{ id: 'sabedoria', level: 2 }],
  },
  {
    id: 'fenix',
    branch: 'espirito',
    name: 'Segundo Fôlego',
    description: 'Volta uma vez com 40% da vida ao cair',
    maxLevel: 1,
    baseCost: 600,
    effect: 1,
    requires: [
      { id: 'vida', level: 5 },
      { id: 'cura', level: 3 },
    ],
  },
  // Fortuna
  {
    id: 'fortuna',
    branch: 'fortuna',
    name: 'Gato da Sorte',
    description: '+10% de moedas por partida',
    maxLevel: 5,
    baseCost: 70,
    effect: 0.1,
  },
  {
    id: 'cofre',
    branch: 'fortuna',
    name: 'Cofre do Dojo',
    description: 'Começa a partida com +10 moedas',
    maxLevel: 5,
    baseCost: 60,
    effect: 10,
    requires: [{ id: 'fortuna', level: 1 }],
  },
  {
    id: 'trevo',
    branch: 'fortuna',
    name: 'Trevo de Inari',
    description: '+10% de chance de onigiri dos yokais',
    maxLevel: 5,
    baseCost: 90,
    effect: 0.1,
    requires: [{ id: 'fortuna', level: 2 }],
  },
  // Maestria: um treino para cada herói e a Faixa Preta
  {
    id: 'mestre-akari',
    branch: 'mestre',
    hero: 'akari',
    name: 'Maestria de Akari',
    description: 'Só para a Akari: +3% de dano e +4 de vida',
    maxLevel: 5,
    baseCost: 150,
    requires: [{ total: 8 }],
  },
  {
    id: 'mestre-daichi',
    branch: 'mestre',
    hero: 'daichi',
    name: 'Maestria de Daichi',
    description: 'Só para o Daichi: +3% de dano e +4 de vida',
    maxLevel: 5,
    baseCost: 150,
    requires: [{ total: 8 }],
  },
  {
    id: 'mestre-yumi',
    branch: 'mestre',
    hero: 'yumi',
    name: 'Maestria de Yumi',
    description: 'Só para a Yumi: +3% de dano e +4 de vida',
    maxLevel: 5,
    baseCost: 150,
    requires: [{ total: 8 }],
  },
  {
    id: 'faixa',
    branch: 'mestre',
    name: 'Faixa Preta',
    description: '+1,5% de dano, +1,5% de velocidade e +4 de vida',
    maxLevel: 3,
    baseCost: 400,
    requires: [{ total: 45 }],
  },
];

// Custo de cada nível: sobe 60% a cada nível, então os primeiros treinos saem rápido e o último de cada caminho é uma meta.
// Arredondado para não ter preço torto (de 5 em 5 até 100, de 10 em 10 até 1000, depois de 50 em 50).
export const DOJO_COST_GROWTH = 1.6;
export function metaUpgradeCost(upgrade, level) {
  const raw = upgrade.baseCost * DOJO_COST_GROWTH ** level;
  const step = raw < 100 ? 5 : raw < 1000 ? 10 : 50;
  return level === 0 ? upgrade.baseCost : Math.round(raw / step) * step;
}

/** Faixa do Dojo, pela fração de níveis comprados (0 a 1): do cinto branco ao preto. */
export const DOJO_BELTS = [
  { from: 0, name: 'Faixa Branca', kanji: '白帯', color: '#f4f0ea' },
  { from: 0.12, name: 'Faixa Amarela', kanji: '黄帯', color: '#ffd23f' },
  { from: 0.25, name: 'Faixa Laranja', kanji: '橙帯', color: '#ff9f1c' },
  { from: 0.4, name: 'Faixa Verde', kanji: '緑帯', color: '#5fd16a' },
  { from: 0.55, name: 'Faixa Azul', kanji: '青帯', color: '#4f9bff' },
  { from: 0.7, name: 'Faixa Marrom', kanji: '茶帯', color: '#a8744a' },
  { from: 0.88, name: 'Faixa Roxa', kanji: '紫帯', color: '#b866ff' },
  { from: 1, name: 'Faixa Preta', kanji: '黒帯', color: '#2a2a35' },
];
export const dojoBelt = (fraction) => [...DOJO_BELTS].reverse().find((belt) => fraction >= belt.from) ?? DOJO_BELTS[0];

/** Soma dos níveis das melhorias comuns (sem maestria nem Faixa Preta): conta para liberar as maestrias. */
export const metaTotalLevels = (levels) =>
  META_UPGRADES.filter((u) => u.branch !== 'mestre').reduce((sum, u) => sum + (levels[u.id] ?? 0), 0);

/** O que falta para liberar uma melhoria, em texto. `null` quando já está liberada. `levels` é `save.upgrades`. */
export function metaLockedReason(upgrade, levels) {
  for (const need of upgrade.requires ?? []) {
    if (need.total !== undefined) {
      const total = metaTotalLevels(levels);
      if (total < need.total) return `Treine ${need.total} níveis no total (${total}/${need.total})`;
    } else if ((levels[need.id] ?? 0) < need.level) {
      const target = META_UPGRADES.find((u) => u.id === need.id);
      return `Requer ${target.name} nível ${need.level}`;
    }
  }
  return null;
}

/** Quanto gastar para comprar tudo: serve para o Dojo mostrar o progresso. */
export const metaTotalCost = () =>
  META_UPGRADES.reduce(
    (sum, u) => sum + Array.from({ length: u.maxLevel }, (_, level) => metaUpgradeCost(u, level)).reduce((a, b) => a + b, 0),
    0,
  );

// ---------- Progressão de nível ----------
export const xpToNextLevel = (level) => Math.floor(1 + level * 3 + Math.pow(level, 2.2));

// Skins (roupas) dos heróis. O herói é o mesmo; muda só a aparência. Arte renderizada pelo Blender (tools/gerar-skins.py)
// em assets/sprites/heroes/<herói>/skins/<id>/. Onze trajes por herói, em cinco raridades:
//   comum = só cores · incomum = cores e bordado · rara = acessório · épica = outra roupa · lendária = outro personagem.
export const SKIN_RARITIES = {
  comum: { name: 'Comum', color: '#c9d1e3', price: 1000 },
  incomum: { name: 'Incomum', color: '#5fd16a', price: 3000 },
  rara: { name: 'Rara', color: '#4f9bff', price: 8000 },
  epica: { name: 'Épica', color: '#b866ff', price: 20000 },
  lendaria: { name: 'Lendária', color: '#ffb800', price: 60000 },
};

export const SKINS = [
  { id: 'akari-yuki', hero: 'akari', rarity: 'comum', name: 'Yuki 雪', description: 'Traje branco de neve: o ninja que some na nevasca.' },
  { id: 'akari-matcha', hero: 'akari', rarity: 'comum', name: 'Matcha 抹茶', description: 'Verde de chá batido, para a caça nas folhas.' },
  { id: 'akari-kaki', hero: 'akari', rarity: 'comum', name: 'Kaki 柿', description: 'Laranja de caqui maduro, cor de outono.' },
  {
    id: 'akari-asagi',
    hero: 'akari',
    rarity: 'incomum',
    name: 'Asagi 浅葱',
    description: 'Verde-água com faixa cruzada, brasão e bordado dourado.',
  },
  {
    id: 'akari-kurenai',
    hero: 'akari',
    rarity: 'incomum',
    name: 'Kurenai 紅',
    description: 'Carmesim e creme, com brasão, cachecol e bordado.',
  },
  { id: 'akari-kitsune', hero: 'akari', rarity: 'rara', name: 'Kitsune 狐', description: 'Máscara de raposa na testa e orelhas peludas.' },
  { id: 'akari-oni', hero: 'akari', rarity: 'rara', name: 'Oni 鬼', description: 'Máscara de oni e chifres: os yokais é que têm medo.' },
  {
    id: 'akari-tsukikage',
    hero: 'akari',
    rarity: 'epica',
    name: 'Tsukikage 月影',
    description: 'Sombra da lua: ombreiras, capa longa, mãos que brilham e um halo de prata.',
  },
  {
    id: 'akari-hanabi',
    hero: 'akari',
    rarity: 'epica',
    name: 'Hanabi 花火',
    description: 'Yukata de festival com laço gigante, fitas e chamas de fogos de artifício.',
  },
  {
    id: 'akari-kyubi',
    hero: 'akari',
    rarity: 'lendaria',
    name: 'Kyūbi 九尾',
    description: 'A raposa de nove caudas: halo duplo, fogo azul e círculo de selo no chão.',
  },
  {
    id: 'akari-raijin',
    hero: 'akari',
    rarity: 'lendaria',
    name: 'Raijin 雷神',
    description: 'O deus do trovão: asas de raio, chifres, armadura e tempestade em volta.',
  },
  { id: 'daichi-shiro', hero: 'daichi', rarity: 'comum', name: 'Shiro 白', description: 'Haori branco de cerimônia, limpo como a lâmina.' },
  {
    id: 'daichi-midori',
    hero: 'daichi',
    rarity: 'comum',
    name: 'Midori 緑',
    description: 'Verde de bambu, calmo como um dojo ao amanhecer.',
  },
  { id: 'daichi-murasaki', hero: 'daichi', rarity: 'comum', name: 'Murasaki 紫', description: 'Roxo nobre das vestes da corte.' },
  {
    id: 'daichi-ai',
    hero: 'daichi',
    rarity: 'incomum',
    name: 'Ai 藍',
    description: 'Índigo de Edo com faixa cruzada, brasão e bordado branco.',
  },
  {
    id: 'daichi-kinpaku',
    hero: 'daichi',
    rarity: 'incomum',
    name: 'Kinpaku 金箔',
    description: 'Creme e folha de ouro, com brasão e faixa vermelha.',
  },
  {
    id: 'daichi-ronin',
    hero: 'daichi',
    rarity: 'rara',
    name: 'Rōnin 浪人',
    description: 'Chapéu de palha e cachecol rubro: o samurai sem senhor.',
  },
  {
    id: 'daichi-akaoni',
    hero: 'daichi',
    rarity: 'rara',
    name: 'Aka-Oni 赤鬼',
    description: 'Máscara e chifres do oni vermelho da guerra.',
  },
  {
    id: 'daichi-yoroi',
    hero: 'daichi',
    rarity: 'epica',
    name: 'Yoroi 鎧',
    description: 'Armadura negra e carmesim completa, com elmo de lua e capa.',
  },
  {
    id: 'daichi-shiroyoroi',
    hero: 'daichi',
    rarity: 'epica',
    name: 'Shiro-Yoroi 白鎧',
    description: 'Armadura branca de general, elmo de chifres, capa e mãos de luz.',
  },
  {
    id: 'daichi-shogun',
    hero: 'daichi',
    rarity: 'lendaria',
    name: 'Shōgun 将軍',
    description: 'Ouro de comandante supremo: elmo de sol, capa, halo duplo e chamas.',
  },
  {
    id: 'daichi-shura',
    hero: 'daichi',
    rarity: 'lendaria',
    name: 'Shura 修羅',
    description: 'O general demônio: elmo de chifres, asas de fogo rubro e aura de guerra.',
  },
  { id: 'yumi-yuki', hero: 'yumi', rarity: 'comum', name: 'Yuki 雪', description: 'Vestes brancas de sacerdotisa do inverno.' },
  { id: 'yumi-momo', hero: 'yumi', rarity: 'comum', name: 'Momo 桃', description: 'Rosa de flor de pêssego.' },
  { id: 'yumi-matcha', hero: 'yumi', rarity: 'comum', name: 'Matcha 抹茶', description: 'Verde-chá, fresca como um jardim de templo.' },
  { id: 'yumi-tsuki', hero: 'yumi', rarity: 'incomum', name: 'Tsuki 月', description: 'Creme e dourado da lua, com brasão e faixa azul.' },
  { id: 'yumi-umi', hero: 'yumi', rarity: 'incomum', name: 'Umi 海', description: 'Água-marinha com bordado branco, faixa e brasão.' },
  {
    id: 'yumi-kitsune',
    hero: 'yumi',
    rarity: 'rara',
    name: 'Kitsune 狐',
    description: 'Orelhas e três caudas de raposa: a yokai que virou aliada.',
  },
  {
    id: 'yumi-miko',
    hero: 'yumi',
    rarity: 'rara',
    name: 'Miko 巫女',
    description: 'Sacerdotisa de santuário em vermelho e branco, com flores no cabelo.',
  },
  {
    id: 'yumi-tsukuyomi',
    hero: 'yumi',
    rarity: 'epica',
    name: 'Tsukuyomi 月読',
    description: 'Deus da noite: fitas de luz, halo lunar e esferas de prata em órbita.',
  },
  {
    id: 'yumi-sakurahime',
    hero: 'yumi',
    rarity: 'epica',
    name: 'Sakura-hime 桜姫',
    description: 'Princesa das cerejeiras: laço enorme, flores, fitas e chuva de pétalas.',
  },
  {
    id: 'yumi-tenjo',
    hero: 'yumi',
    rarity: 'lendaria',
    name: 'Tenjō 天女',
    description: 'Dama celestial: asas de luz, halo duplo, fitas e selo dourado no chão.',
  },
  {
    id: 'yumi-amaterasu',
    hero: 'yumi',
    rarity: 'lendaria',
    name: 'Amaterasu 天照',
    description: 'A deusa do sol: disco solar, asas e caudas de fogo e um selo ardente.',
  },
];

export const skinById = (id) => SKINS.find((skin) => skin.id === id) ?? null;

// Emotes: o herói faz uma pose (a arte vem do Blender, `emotes.png` de cada herói ou skin: 6 quadros x 4 linhas, de frente)
// e um ícone sobe sobre a cabeça. Teclas Z X C V no computador; botões na tela do celular.
export const EMOTES = {
  path: 'assets/sprites/emotes',
  duration: 1.5, // segundos de cada emote
  frames: 6,
  iconSize: 46, // lado do ícone na tela
  list: [
    { id: 'aceno', label: 'Olá', icon: 'coracao', row: 0, key: 'KeyZ' },
    { id: 'comemorar', label: 'Comemorar', icon: 'estrela', row: 1, key: 'KeyX' },
    { id: 'reverencia', label: 'Reverência', icon: 'sakura', row: 2, key: 'KeyC' },
    { id: 'desafio', label: 'Desafio', icon: 'chama', row: 3, key: 'KeyV' },
  ],
};
