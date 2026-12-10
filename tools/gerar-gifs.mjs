// Gera os GIFs do README rodando o jogo de verdade em Node, sem navegador.
// Uso: npm install && npm run gifs
//
// O jogo roda com um bot (o mesmo do simulador), e o renderer.js desenha
// cada quadro num canvas do pacote "canvas". Os quadros viram GIF com "gifenc".

import { writeFileSync, mkdirSync } from 'node:fs';
import { createCanvas } from 'canvas';
import gifenc from 'gifenc';

const { GIFEncoder, quantize, applyPalette } = gifenc;

const WIDTH = 480;
const HEIGHT = 270;
const FPS = 15;
const OUT_DIR = new URL('../docs/media/', import.meta.url);

// ---------- Ambiente mínimo de navegador para o renderer ----------
const memory = {};
globalThis.localStorage = { getItem: (k) => memory[k] ?? null, setItem: (k, v) => (memory[k] = v) };
globalThis.window = { innerWidth: WIDTH, innerHeight: HEIGHT, devicePixelRatio: 1, addEventListener() {} };

const { HEROES } = await import('../js/config.js');
const { Game } = await import('../js/game.js');
const { Renderer } = await import('../js/renderer.js');
const { loadSave } = await import('../js/storage.js');

const noInput = { joystickVisual: null };

function botDirection(game) {
  const { player } = game;
  let x = 0;
  let y = 0;
  for (const enemy of game.enemies) {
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
function prepareGame(heroId, seconds, preferWeapons = []) {
  const hero = HEROES.find((h) => h.id === heroId);
  let pending = [];
  const game = new Game(hero, loadSave(), { onLevelUp: (c) => (pending = c), onGameOver() {} });
  game.view = { width: WIDTH, height: HEIGHT };
  game.player.stats.maxHp = 99999; // o herói não morre enquanto gravamos
  game.player.hp = 99999;
  while (game.time < seconds) {
    game.update(1 / 60, { direction: botDirection(game) });
    if (game.state === 'levelup') {
      const pick = pending.find((c) => preferWeapons.includes(c.id)) ?? pending[0];
      game.applyChoice(pick);
    }
  }
  return game;
}

function record(name, game, { frames = 54, onFrame } = {}) {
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
    const { data } = ctx.getImageData(0, 0, WIDTH, HEIGHT);
    const palette = quantize(data, 128);
    gif.writeFrame(applyPalette(data, palette), WIDTH, HEIGHT, { palette, delay: 1000 / FPS });
  }

  gif.finish();
  const path = new URL(`${name}.gif`, OUT_DIR);
  writeFileSync(path, gif.bytes());
  console.log(`${name}.gif  ${(gif.bytes().length / 1024).toFixed(0)} KB`);
}

mkdirSync(OUT_DIR, { recursive: true });

record('gameplay', prepareGame('yumi', 200, ['kitsunebi', 'taiko']));

record('especial', prepareGame('daichi', 150, ['katana']), {
  frames: 36,
  onFrame: (game, f) => {
    if (f === 6) {
      game.ultimateCharge = 999;
      game.useUltimate();
    }
  },
});

record('chefe', prepareGame('akari', 302, ['shuriken', 'ofuda']), { frames: 54 });

for (const hero of HEROES) {
  record(`heroi-${hero.id}`, prepareGame(hero.id, 75, [hero.weapon]), { frames: 30 });
}
