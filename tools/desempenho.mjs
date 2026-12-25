// Mede quanto custa um quadro com muitos yokais: a lógica (game.update) e o desenho (renderer.render).
// Uso: npm run desempenho        (o desenho usa o pacote "canvas"; sem ele, mede só a lógica)
//
// O desenho em Node roda na CPU (Cairo), então é bem mais lento que um navegador com GPU: serve para
// comparar versões do jogo entre si, não para dizer quantos FPS um celular faz.

import { performance } from 'node:perf_hooks';

const memory = {};
globalThis.localStorage = { getItem: (k) => memory[k] ?? null, setItem: (k, v) => (memory[k] = v) };

const { HEROES, WEAPONS, MAX_WEAPONS, mapById } = await import('../js/config.js');
const { Game } = await import('../js/game.js');

const COUNTS = [100, 300, 600];
const FRAMES = Number(process.argv[2] ?? 600);
const STEP = 1 / 60;
const TYPES = ['hitodama', 'kappa', 'karakasa', 'oni', 'kitsune', 'tengu'];

/** Partida no meio do jogo: quatro armas no nível máximo, herói que não morre e a horda sempre cheia. */
function arena(count) {
  const game = new Game(HEROES[0], { upgrades: {} }, { onLevelUp() {}, onGameOver() {} }, mapById('asakusa'));
  game.view = { width: 1280, height: 720 };
  game.player.stats.maxHp = game.player.hp = 1e9;
  game.weapons = Object.entries(WEAPONS)
    .filter(([, w]) => !w.evolved)
    .slice(0, MAX_WEAPONS)
    .map(([id, w]) => ({ id, level: w.levels.length, timer: Math.random() }));
  game.time = 200;
  game.updateSpawns = () => {}; // a horda é controlada aqui
  game.fill = () => {
    for (let i = game.enemies.length; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 200 + Math.random() * 700;
      game.spawnEnemy(TYPES[i % TYPES.length], { x: game.player.x + Math.cos(a) * d, y: game.player.y + Math.sin(a) * d, hpMult: 50 });
    }
  };
  game.fill();
  return game;
}

function stats(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  const at = (q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
  return { median: at(0.5), p95: at(0.95) };
}

const ms = (v) => `${v.toFixed(2).padStart(6)} ms`;
const still = { direction: { x: 0, y: 0 }, joystickVisual: null };

async function tryCanvas() {
  try {
    const { default: canvasPackage } = await import('canvas');
    return canvasPackage;
  } catch {
    return null;
  }
}

const canvasPackage = await tryCanvas();
let makeRenderer = null;
if (canvasPackage) {
  const { createCanvas } = canvasPackage;
  globalThis.window = { innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, addEventListener() {} };
  globalThis.document = { createElement: () => createCanvas(128, 128) };
  globalThis.Image = class {
    set src(_) {} // sem arte: mede o desenho básico, igual em toda máquina
  };
  const { Renderer } = await import('../js/renderer.js');
  makeRenderer = (width, height) => {
    window.innerWidth = width;
    window.innerHeight = height;
    return new Renderer(createCanvas(width, height));
  };
}

console.log(`Kizuna Rush · custo por quadro (${FRAMES} quadros por cenário, Node ${process.version})\n`);
console.log('yokais   lógica mediana   lógica p95   desenho 1280x720   desenho retrato 390x844');
for (const count of COUNTS) {
  const game = arena(count);
  const logic = [];
  for (let f = 0; f < FRAMES; f++) {
    game.fill();
    game.state = 'playing';
    const t = performance.now();
    game.update(STEP, still);
    logic.push(performance.now() - t);
  }
  const l = stats(logic);
  const draw = (width, height) => {
    if (!makeRenderer) return '      sem canvas';
    const renderer = makeRenderer(width, height);
    game.view = { width: renderer.worldWidth, height: renderer.worldHeight };
    const samples = [];
    for (let f = 0; f < Math.min(FRAMES, 120); f++) {
      const t = performance.now();
      renderer.render(game, still, STEP);
      samples.push(performance.now() - t);
    }
    return ms(stats(samples).median);
  };
  console.log(`${String(count).padStart(6)}   ${ms(l.median)}        ${ms(l.p95)}    ${draw(1280, 720)}          ${draw(390, 844)}`);
}
console.log('\nUm quadro a 60 FPS tem 16,7 ms para lógica e desenho juntos.');
