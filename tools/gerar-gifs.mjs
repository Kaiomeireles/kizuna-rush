// Gera os GIFs do README rodando o jogo de verdade em Node, sem navegador.
// Uso: npm install && npm run gifs
//
// O jogo roda com um bot (o mesmo do simulador), e o renderer.js desenha
// cada quadro num canvas do pacote "canvas", com os sprites 3D dos heróis e dos yokais.
// Os quadros viram GIF com "gifenc".

import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import canvasPackage from 'canvas';
import gifenc from 'gifenc';

const { createCanvas, Image: CanvasImage } = canvasPackage;
const { GIFEncoder, quantize, applyPalette } = gifenc;

const WIDTH = 480;
const HEIGHT = 270;
const FPS = 15;
const OUT_DIR = new URL('../docs/media/', import.meta.url);

// ---------- Ambiente mínimo de navegador para o renderer ----------
const memory = {};
globalThis.localStorage = { getItem: (k) => memory[k] ?? null, setItem: (k, v) => (memory[k] = v) };
globalThis.window = { innerWidth: WIDTH, innerHeight: HEIGHT, devicePixelRatio: 1, addEventListener() {} };
globalThis.document = { createElement: () => createCanvas(128, 128) };
// Os sprites são carregados por `new Image()` com uma URL file://; o canvas só entende caminhos.
globalThis.Image = class extends CanvasImage {
  set src(value) {
    super.src = String(value).startsWith('file:') ? fileURLToPath(value) : value;
  }
  get src() {
    return super.src;
  }
};

const { ENEMIES, HEROES, MAPS, YOKAI_SPRITES, SPRITES, WEAPONS, mapById } = await import('../js/config.js');
const { Game } = await import('../js/game.js');
const { Renderer } = await import('../js/renderer.js');
const { SpriteLibrary } = await import('../js/sprites.js');
const { loadSave } = await import('../js/storage.js');

const noInput = { joystickVisual: null };
const FONT = '"Hiragino Sans", "Noto Sans JP", "Helvetica Neue", sans-serif';

function botDirection(game) {
  const { player } = game;
  let x = 0;
  let y = 0;
  for (const enemy of game.enemies) {
    if (enemy.phased) continue;
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 110) {
      x += (dx / d) * (110 - d);
      y += (dy / d) * (110 - d);
    }
  }
  const length = Math.hypot(x, y);
  return length > 1 ? { x: x / length, y: y / length } : { x: 0.3, y: 0.1 };
}

/** Cria uma partida e avança até `seconds`, escolhendo cartas e guardando o especial. */
function prepareGame(heroId, seconds, { prefer = [], map = MAPS[0], setup } = {}) {
  const hero = HEROES.find((h) => h.id === heroId);
  let pending = [];
  const game = new Game(hero, loadSave(), { onLevelUp: (c) => (pending = c), onGameOver() {} }, map);
  game.view = { width: WIDTH, height: HEIGHT };
  game.player.stats.maxHp = 99999; // o herói não morre enquanto gravamos
  game.player.hp = 99999;
  setup?.(game);
  while (game.time < seconds) {
    game.update(1 / 60, { direction: botDirection(game) });
    if (game.state === 'levelup') {
      const pick = pending.find((c) => c.kind === 'evolution') ?? pending.find((c) => prefer.includes(c.id)) ?? pending[0];
      game.applyChoice(pick);
    }
  }
  return game;
}

function save(name, gif) {
  gif.finish();
  writeFileSync(new URL(`${name}.gif`, OUT_DIR), gif.bytes());
  console.log(`${name}.gif  ${(gif.bytes().length / 1024).toFixed(0)} KB`);
}

function writeFrame(gif, ctx, width, height) {
  const { data } = ctx.getImageData(0, 0, width, height);
  const palette = quantize(data, 128);
  gif.writeFrame(applyPalette(data, palette), width, height, { palette, delay: 1000 / FPS });
}

/** Faixa de legenda embaixo do quadro: título colorido e uma linha de texto. */
function drawCaption(ctx, width, height, { title, text, color }) {
  const h = 46;
  ctx.fillStyle = 'rgba(10, 7, 22, 0.82)';
  ctx.fillRect(0, height - h, width, h);
  ctx.fillStyle = color;
  ctx.fillRect(0, height - h, 4, h);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.font = `800 15px ${FONT}`;
  ctx.fillText(title, 14, height - h + 19);
  ctx.fillStyle = '#d8d3ee';
  ctx.font = `500 12px ${FONT}`;
  ctx.fillText(text, 14, height - h + 36);
}

function record(name, game, { frames = 54, onFrame, caption } = {}) {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const renderer = new Renderer(canvas);
  const ctx = canvas.getContext('2d');
  const gif = GIFEncoder();
  const ticksPerFrame = Math.round(60 / FPS);

  for (let f = 0; f < frames; f++) {
    onFrame?.(game, f);
    for (let t = 0; t < ticksPerFrame; t++) {
      game.update(1 / 60, { direction: botDirection(game) });
      if (game.state === 'levelup') game.applyChoice(game.rollChoices()[0]);
    }
    renderer.render(game, noInput, 1 / FPS);
    if (caption) drawCaption(ctx, WIDTH, HEIGHT, caption);
    writeFrame(gif, ctx, WIDTH, HEIGHT);
  }
  save(name, gif);
}

/** Palco escuro com brilho da cor do herói e uma sombra no chão, usado nos giros e no bestiário. */
function drawStage(ctx, width, height, color, floorY) {
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#16102b');
  bg.addColorStop(1, '#0a0716');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  const glow = ctx.createRadialGradient(width / 2, floorY, 4, width / 2, floorY, width * 0.55);
  glow.addColorStop(0, `${color}55`);
  glow.addColorStop(1, `${color}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
}

/** Herói girando pelas 8 direções, parado e correndo. Mostra a arte 3D de perto. */
function recordTurntable(hero) {
  const SIZE = 240;
  const canvas = createCanvas(SIZE, SIZE);
  const ctx = canvas.getContext('2d');
  const sprites = new SpriteLibrary();
  sprites.load(hero.id);
  const gif = GIFEncoder();
  const zoom = 2.6;
  const frames = 8 * 6;

  for (let f = 0; f < frames; f++) {
    const direction = Math.floor(f / 6);
    drawStage(ctx, SIZE, SIZE, hero.color, 150);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(SIZE / 2, 156, 38, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(SIZE / 2, 118);
    ctx.scale(zoom, zoom);
    ctx.imageSmoothingEnabled = true;
    sprites.draw(ctx, hero.id, { x: 0, y: 0, angle: (direction * Math.PI) / 4, time: f / FPS, speed: 100 });
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 17px ${FONT}`;
    ctx.fillText(hero.name.split(' ')[0], SIZE / 2, 205);
    ctx.fillStyle = hero.color;
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText(`${hero.role.toUpperCase()} ${hero.glyph}`, SIZE / 2, 223);
    writeFrame(gif, ctx, SIZE, SIZE);
  }
  save(`giro-${hero.id}`, gif);
}

/** Todos os yokais andando em fila, cada um com o nome e o que faz. */
function recordBestiary() {
  const W = 800;
  const H = 250;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const sprites = new SpriteLibrary();
  sprites.loadYokai();
  const order = ['hitodama', 'kappa', 'karakasa', 'kitsune', 'tengu', 'oni', 'gashadokuro'];
  const notes = {
    hitodama: 'chega em bando',
    kappa: 'aguenta mais',
    karakasa: 'rápido, pula',
    kitsune: 'some e reaparece',
    tengu: 'mergulha reto',
    oni: 'tanque, bate forte',
    gashadokuro: 'chefe gigante',
  };
  const gif = GIFEncoder();
  const frames = 18;
  for (let f = 0; f < frames; f++) {
    drawStage(ctx, W, H, '#7c5cff', 150);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.fillRect(0, 168, W, 2);
    order.forEach((id, i) => {
      const x = 66 + i * 111;
      // Mesmo tamanho relativo do jogo, só ampliado; o chefe encolhe para caber na fila.
      const zoom = { gashadokuro: 0.9, oni: 1.5 }[id] ?? 1.9;
      ctx.save();
      ctx.translate(x, 118);
      ctx.scale(zoom, zoom);
      sprites.drawYokai(ctx, id, { x: 0, y: 0, radius: ENEMIES[id].radius, angle: Math.PI / 2, time: f / FPS });
      ctx.restore();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 13px ${FONT}`;
      ctx.fillText(`${ENEMIES[id].glyph} ${ENEMIES[id].name}`, x, 196);
      ctx.fillStyle = '#b9b2d8';
      ctx.font = `500 11px ${FONT}`;
      ctx.fillText(notes[id], x, 213);
    });
    writeFrame(gif, ctx, W, H);
  }
  save('bestiario', gif);
}

mkdirSync(OUT_DIR, { recursive: true });
const hero = (id) => HEROES.find((h) => h.id === id);

// ---------- Partidas ----------
record('gameplay', prepareGame('yumi', 200, { prefer: ['kitsunebi', 'taiko'] }), {
  caption: { title: 'Yumi · Asakusa', text: 'Ofuda, Kitsunebi e Taiko contra a horda', color: hero('yumi').color },
});

record('especial', prepareGame('daichi', 150, { prefer: ['katana'] }), {
  frames: 36,
  caption: { title: 'Especial Kizuna', text: 'Corte do Horizonte: um corte que atravessa a tela', color: hero('daichi').color },
  onFrame: (game, f) => {
    if (f === 6) {
      game.ultimateCharge = 999;
      game.useUltimate();
    }
  },
});

record('chefe', prepareGame('akari', 302, { prefer: ['shuriken', 'ofuda'] }), {
  frames: 54,
  caption: { title: 'Gashadokuro', text: 'Aos 5 minutos a horda de oni chega com o chefe', color: '#e8e1ff' },
});

// Um GIF de partida por herói, com o que ele faz.
const heroNotes = {
  akari: 'Shuriken em leque no yokai mais próximo. A mais rápida, mas frágil.',
  daichi: 'Katana em arco. Aguenta a multidão e bate mais forte.',
  yumi: 'Ofuda que explode em área. Controla grupos inteiros.',
};
for (const h of HEROES) {
  record(`heroi-${h.id}`, prepareGame(h.id, 75, { prefer: [h.weapon] }), {
    frames: 36,
    caption: { title: `${h.name} · ${h.role}`, text: heroNotes[h.id], color: h.color },
  });
  recordTurntable(h);
}

// ---------- Novidades da v0.2.0 ----------
const kyoto = mapById('kyoto');
record('mapa-asakusa', prepareGame('akari', 60, { prefer: ['shuriken'] }), {
  frames: 30,
  caption: { title: 'Neo-Tóquio · Asakusa', text: 'Ruas de neon, lanternas e torii. Mapa de introdução.', color: MAPS[0].palette.accent },
});
record('mapa-kyoto', prepareGame('daichi', 150, { prefer: ['katana'], map: kyoto }), {
  frames: 30,
  caption: {
    title: 'Caminho dos Mil Torii · Kyoto',
    text: 'Fileiras de torii, bordos e muitas Kitsune e Tengu.',
    color: kyoto.palette.accent,
  },
});

record(
  'kusarigama',
  prepareGame('daichi', 80, {
    setup: (game) => game.weapons.push({ id: 'kusarigama', level: 5, timer: 0 }),
  }),
  {
    frames: 36,
    caption: { title: WEAPONS.kusarigama.name, text: 'A foice sai, corta, e volta cortando de novo.', color: '#dfe4f2' },
  },
);

record(
  'evolucao',
  prepareGame('akari', 60, {
    prefer: ['shuriken'],
    setup: (game) => {
      game.weapons[0].level = 5; // a passiva só entra na hora, para a evolução não acontecer antes de gravar
    },
  }),
  {
    frames: 42,
    caption: { title: 'Evolução de arma', text: 'Shuriken no nível 5 + Passo do Vento = Fūma Tempestade', color: '#ffd23f' },
    onFrame: (game, f) => {
      if (f === 4) game.passives.vento = 1;
      if (f === 5) {
        game.pendingLevelUps = 1;
        game.applyChoice(game.rollChoices().find((c) => c.kind === 'evolution'));
      }
    },
  },
);

recordBestiary();
console.log(`${SPRITES.heroes.length} heróis e ${Object.keys(YOKAI_SPRITES.scale).length} yokais com sprite.`);
