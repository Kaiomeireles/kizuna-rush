// Testes do comportamento da Kitsune e do Tengu. Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { ENEMIES, HEROES, WAVES } = await import('../js/config.js');
const { Game } = await import('../js/game.js');

const STEP = 1 / 60;
const newGame = () => {
  const game = new Game(HEROES[0], { upgrades: {} }, { onLevelUp() {}, onGameOver() {} });
  game.spawnTimer = 999; // só os yokais do teste
  return game;
};
const run = (game, seconds) => {
  for (let t = 0; t < seconds; t += STEP) game.update(STEP, { direction: { x: 0, y: 0 } });
};

test('Kitsune e Tengu existem e entram nas ondas', () => {
  for (const id of ['kitsune', 'tengu']) {
    assert.ok(ENEMIES[id], id);
    assert.ok(WAVES.some((wave) => wave.pool.includes(id)), `${id} aparece em alguma onda`);
  }
});

test('Kitsune some, não leva dano e reaparece perto do herói', () => {
  const game = newGame();
  game.spawnEnemy('kitsune', { x: 300, y: 0 });
  const kitsune = game.enemies[0];
  kitsune.timer = 0.01; // some logo
  run(game, 0.1);
  assert.equal(kitsune.phased, true);
  const hp = kitsune.hp;
  game.damageEnemy(kitsune, 50);
  assert.equal(kitsune.hp, hp, 'sumida não leva dano');
  assert.equal(game.nearestEnemy(game.player, 1000), null, 'sumida não é alvo');

  run(game, ENEMIES.kitsune.blink.vanish + 0.2);
  assert.equal(kitsune.phased, false);
  const [min, max] = ENEMIES.kitsune.blink.distance;
  const d = Math.hypot(kitsune.x - game.player.x, kitsune.y - game.player.y);
  assert.ok(d >= min * 0.5 && d <= max + 40, `reapareceu a ${Math.round(d)}px`);
});

test('Tengu avisa parado e depois mergulha em linha reta', () => {
  const game = newGame();
  game.spawnEnemy('tengu', { x: 400, y: 0 });
  const tengu = game.enemies[0];
  tengu.timer = 0.01;
  run(game, 0.05);
  assert.equal(tengu.mode, 'warn');
  const parado = { x: tengu.x, y: tengu.y };
  run(game, 0.3);
  assert.deepEqual({ x: tengu.x, y: tengu.y }, parado, 'no aviso fica parado');

  run(game, ENEMIES.tengu.dash.warn);
  assert.equal(tengu.mode, 'dash');
  const antes = { x: tengu.x, y: tengu.y };
  run(game, 0.2);
  assert.ok(Math.abs(tengu.y - antes.y) < 1, 'mergulho em linha reta');
  assert.ok(Math.abs(tengu.x - antes.x) > ENEMIES.tengu.dash.speed * 0.15, 'mergulho é rápido');

  run(game, 0.6);
  assert.equal(tengu.mode, 'walk');
});
